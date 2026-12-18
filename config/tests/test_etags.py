import json
from urllib.parse import quote

from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import URLPattern, URLResolver, get_resolver

from config.views.static_page_view import StaticPageView
from config.views.template_view_with_context import TemplateViewWithContext

GTM_MARKER = b"googletagmanager.com"


def _prefs(**preferences):
    return quote(json.dumps(preferences))


def _cookie_header(**cookies):
    return "; ".join(f"{name}={value}" for name, value in cookies.items())


class TestStaticPageETags(TestCase):
    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_static_page_returns_etag_and_304_on_match(self):
        response = self.client.get("/about-this-service")
        assert response.status_code == 200
        etag = response.headers.get("ETag")
        assert etag is not None
        assert "Cookie" in response.headers.get("Vary", "")
        assert "X-Robots-Tag" not in response.headers

        not_modified = self.client.get("/about-this-service", HTTP_IF_NONE_MATCH=etag)
        assert not_modified.status_code == 304
        assert not_modified.content == b""
        assert "Cookie" in not_modified.headers.get("Vary", "")
        assert "X-Robots-Tag" not in not_modified.headers

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_static_page_returns_200_on_mismatched_etag(self):
        response = self.client.get("/about-this-service", HTTP_IF_NONE_MATCH='"different-etag"')
        assert response.status_code == 200

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_granting_consent_changes_etag_and_renders_gtm(self):
        no_consent = self.client.get("/about-this-service")
        assert GTM_MARKER not in no_consent.content

        consented = self.client.get(
            "/about-this-service",
            HTTP_IF_NONE_MATCH=no_consent.headers["ETag"],
            HTTP_COOKIE=_cookie_header(cookie_preferences_set="true", cookie_preferences=_prefs(usage=True)),
        )
        assert consented.status_code == 200
        assert consented.headers["ETag"] != no_consent.headers["ETag"]
        assert "Cookie" in consented.headers.get("Vary", "")
        assert GTM_MARKER in consented.content

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_withdrawing_consent_does_not_revalidate_gtm_copy(self):
        consented = self.client.get(
            "/about-this-service",
            HTTP_COOKIE=_cookie_header(cookie_preferences_set="true", cookie_preferences=_prefs(usage=True)),
        )
        assert GTM_MARKER in consented.content

        withdrawn = self.client.get(
            "/about-this-service",
            HTTP_IF_NONE_MATCH=consented.headers["ETag"],
            HTTP_COOKIE=_cookie_header(cookie_preferences_set="true", cookie_preferences=_prefs(usage=False)),
        )
        assert withdrawn.status_code == 200
        assert GTM_MARKER not in withdrawn.content

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_legacy_cookies_policy_consent_is_reflected_in_etag(self):
        no_consent_etag = self.client.get("/about-this-service").headers["ETag"]

        legacy = self.client.get(
            "/about-this-service",
            HTTP_IF_NONE_MATCH=no_consent_etag,
            HTTP_COOKIE=_cookie_header(cookies_policy=_prefs(usage=True)),
        )
        assert legacy.status_code == 200
        assert GTM_MARKER in legacy.content

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_consent_states_that_hide_gtm_share_the_no_consent_etag(self):
        no_consent_etag = self.client.get("/about-this-service").headers["ETag"]

        cookie_headers = {
            # Banner default written before the user has chosen
            "unconfirmed default": _cookie_header(cookie_preferences=_prefs(usage=True)),
            # Duplicate cookie_preferences: consent_cookie_cleanup.ts will remove the stale one
            "duplicate preferences": "cookie_preferences_set=true; "
            f"cookie_preferences={_prefs(usage=True)}; cookie_preferences={_prefs(usage=False)}",
            "malformed preferences": _cookie_header(cookie_preferences_set="true", cookie_preferences="not-json"),
        }
        for label, cookie_header in cookie_headers.items():
            response = self.client.get(
                "/about-this-service", HTTP_IF_NONE_MATCH=no_consent_etag, HTTP_COOKIE=cookie_header
            )
            assert response.status_code == 304, label

    def test_etag_changes_with_build_timestamp(self):
        with override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z"):
            etag_first = self.client.get("/about-this-service").headers["ETag"]
        with override_settings(BUILD_TIMESTAMP="2026-12-11T15:00:00Z"):
            etag_second = self.client.get("/about-this-service").headers["ETag"]

        assert etag_first != etag_second

    def test_etags_are_bypassed_in_debug_mode(self):
        with override_settings(DEBUG=True, BUILD_TIMESTAMP="2026-12-10T15:00:00Z"):
            response = self.client.get("/about-this-service")
            assert response.status_code == 200
            assert "ETag" not in response.headers

            conditional = self.client.get("/about-this-service", HTTP_IF_NONE_MATCH='"anything"')
            assert conditional.status_code == 200

    def test_etags_are_bypassed_when_build_timestamp_unknown(self):
        with override_settings(DEBUG=False, BUILD_TIMESTAMP="unknown"):
            response = self.client.get("/about-this-service")
            assert response.status_code == 200
            assert "ETag" not in response.headers

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z", DEBUG=False)
    def test_dynamic_pages_do_not_get_build_etag(self):
        for url in ("/search/advanced", "/courts-and-coverage"):
            response = self.client.get(url)
            assert response.status_code == 200
            assert "ETag" not in response.headers

    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_glossary_etag_varies_with_letter_query(self):
        etag_a = self.client.get("/glossary?letter=a").headers["ETag"]
        etag_b = self.client.get("/glossary?letter=b").headers["ETag"]
        assert etag_a != etag_b

    def test_static_page_does_not_set_csrf_cookie(self):
        response = self.client.get("/contact-us")
        assert response.status_code == 200
        assert "csrftoken" not in response.cookies


# Pages built on TemplateViewWithContext that render content which can change between
# deploys (database or API data, search results), so must not be StaticPageViews.
DYNAMIC_TEMPLATE_VIEWS = {
    "AdvancedSearchView",
    "CourtOrTribunalView",
    "CourtsAndCoverageView",
    "CourtsTribunalsListView",
    "SearchResultsView",
}


def _routed_view_classes(patterns=None):
    for pattern in get_resolver().url_patterns if patterns is None else patterns:
        if isinstance(pattern, URLResolver):
            yield from _routed_view_classes(pattern.url_patterns)
        elif isinstance(pattern, URLPattern) and hasattr(pattern.callback, "view_class"):
            yield pattern.callback.view_class


class TestStaticPageViewCoverage(SimpleTestCase):
    def test_every_content_page_is_a_static_page_view_or_listed_as_dynamic(self):
        """
        A new page built on TemplateViewWithContext must either be a StaticPageView (and get
        ETags) or be added to DYNAMIC_TEMPLATE_VIEWS, so the choice is never made by omission.
        """
        unclassified = {
            view.__name__
            for view in _routed_view_classes()
            if issubclass(view, TemplateViewWithContext)
            and not issubclass(view, StaticPageView)
            and view.__name__ not in DYNAMIC_TEMPLATE_VIEWS
        }
        assert not unclassified, f"Make these StaticPageViews or add them to DYNAMIC_TEMPLATE_VIEWS: {unclassified}"

    def test_dynamic_views_are_not_static_page_views(self):
        routed = {view.__name__: view for view in _routed_view_classes()}
        for name in DYNAMIC_TEMPLATE_VIEWS:
            assert name in routed, f"{name} is no longer routed; remove it from DYNAMIC_TEMPLATE_VIEWS"
            assert not issubclass(routed[name], StaticPageView), name
