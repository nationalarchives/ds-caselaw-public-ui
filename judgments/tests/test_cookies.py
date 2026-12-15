import json
from http.cookies import SimpleCookie
from unittest.mock import patch
from urllib.parse import quote

from django.test import RequestFactory, TestCase

from judgments.context_processors import cookie_consent, cookie_domain_from_host
from judgments.tests.fixture_data import FakeSearchResponse


def encoded_preferences(**preferences):
    return quote(json.dumps(preferences, separators=(",", ":")), safe="")


ACCEPTED = encoded_preferences(usage=True, settings=True, marketing=True, essential=True)
REJECTED = encoded_preferences(usage=False, settings=False, marketing=False, essential=True)
LEGACY_ACCEPTED = encoded_preferences(usage=True, settings=True, essential=True)
LEGACY_REJECTED = encoded_preferences(usage=False, settings=False, essential=True)


class TestCookieConsent(TestCase):
    def show_gtm_for_header(self, cookie_header):
        request = RequestFactory().get("/", HTTP_COOKIE=cookie_header)
        return cookie_consent(request)["showGTM"]

    def show_gtm(self, **cookies):
        return self.show_gtm_for_header("; ".join(f"{name}={value}" for name, value in cookies.items()))

    def test_no_consent_cookie_hides_gtm(self):
        assert self.show_gtm() is False

    def test_accepted_in_tna_cookie_banner_shows_gtm(self):
        assert self.show_gtm(cookie_preferences=ACCEPTED, cookie_preferences_set="true") is True

    def test_rejected_in_tna_cookie_banner_hides_gtm(self):
        assert self.show_gtm(cookie_preferences=REJECTED, cookie_preferences_set="true") is False

    def test_default_tna_preferences_before_choice_hide_gtm(self):
        assert self.show_gtm(cookie_preferences=REJECTED) is False

    def test_default_tna_preferences_before_choice_do_not_override_legacy_acceptance(self):
        assert self.show_gtm(cookie_preferences=REJECTED, cookies_policy=LEGACY_ACCEPTED) is True

    def test_legacy_accepted_cookie_still_shows_gtm(self):
        assert self.show_gtm(cookies_policy=LEGACY_ACCEPTED) is True

    def test_legacy_rejected_cookie_hides_gtm(self):
        assert self.show_gtm(cookies_policy=LEGACY_REJECTED) is False

    def test_choice_in_tna_cookie_banner_overrides_legacy_acceptance(self):
        assert (
            self.show_gtm(cookie_preferences=REJECTED, cookie_preferences_set="true", cookies_policy=LEGACY_ACCEPTED)
            is False
        )

    def test_choice_in_tna_cookie_banner_overrides_legacy_rejection(self):
        assert (
            self.show_gtm(cookie_preferences=ACCEPTED, cookie_preferences_set="true", cookies_policy=LEGACY_REJECTED)
            is True
        )

    def test_preferences_set_without_preferences_hides_gtm(self):
        assert self.show_gtm(cookie_preferences_set="true", cookies_policy=LEGACY_ACCEPTED) is False

    def test_preferences_without_usage_hide_gtm(self):
        assert (
            self.show_gtm(cookie_preferences=encoded_preferences(essential=True), cookie_preferences_set="true")
            is False
        )

    def test_non_boolean_usage_hides_gtm(self):
        assert (
            self.show_gtm(cookie_preferences=encoded_preferences(usage="yes"), cookie_preferences_set="true") is False
        )

    def test_invalid_json_hides_gtm(self):
        assert self.show_gtm(cookie_preferences="evil", cookie_preferences_set="true") is False

    def test_json_that_is_not_an_object_hides_gtm(self):
        assert self.show_gtm(cookie_preferences=quote("[true]"), cookie_preferences_set="true") is False

    def test_invalid_legacy_json_hides_gtm(self):
        assert self.show_gtm(cookies_policy="evil") is False

    def test_two_copies_of_preferences_hide_gtm(self):
        header = f"cookie_preferences={REJECTED}; cookie_preferences_set=true; cookie_preferences={ACCEPTED}"
        assert self.show_gtm_for_header(header) is False


class TestGtmRendering(TestCase):
    @patch("judgments.views.index.api_client")
    @patch("judgments.views.index.search_judgments_and_parse_response")
    def get_home(self, cookies, mock_search_judgments_and_parse_response, mock_api_client):
        self.client.cookies = SimpleCookie(cookies)
        mock_search_judgments_and_parse_response.return_value = FakeSearchResponse()
        response = self.client.get("/")
        assert response.status_code == 200
        return response.content

    def test_gtm_rendered_after_accepting_in_tna_cookie_banner(self):
        content = self.get_home({"cookie_preferences": ACCEPTED, "cookie_preferences_set": "true"})
        assert b"googletagmanager.com/ns.html?id=GTM-MMVM4CJ" in content

    def test_gtm_not_rendered_after_rejecting_in_tna_cookie_banner(self):
        content = self.get_home({"cookie_preferences": REJECTED, "cookie_preferences_set": "true"})
        assert b"googletagmanager.com" not in content


class TestBadCookie(TestCase):
    @patch("judgments.views.index.api_client")
    @patch("judgments.views.index.search_judgments_and_parse_response")
    def test_bad_cookie(self, mock_search_judgments_and_parse_response, mock_api_client):
        self.client.cookies = SimpleCookie({"cookies_policy": "evil"})
        mock_search_judgments_and_parse_response.return_value = FakeSearchResponse()
        response = self.client.get("/")
        assert response.status_code == 200
        assert b"googletagmanager.com" not in response.content


class TestCookieDomainFromHost(TestCase):
    def test_keeps_localhost_unchanged(self):
        self.assertEqual(cookie_domain_from_host("localhost"), "localhost")
        self.assertEqual(cookie_domain_from_host("localhost:3000"), "localhost")

    def test_keeps_single_label_hosts_unchanged(self):
        self.assertEqual(cookie_domain_from_host("django"), "django")

    def test_keeps_ip_addresses_unchanged(self):
        self.assertEqual(cookie_domain_from_host("127.0.0.1"), "127.0.0.1")
        self.assertEqual(cookie_domain_from_host("[::1]:3000"), "::1")

    def test_returns_root_domain_for_subdomains(self):
        self.assertEqual(cookie_domain_from_host("www.example.com"), ".example.com")
        self.assertEqual(cookie_domain_from_host("service.sub.example.com"), ".example.com")

    def test_returns_root_domain_for_country_code_domains(self):
        self.assertEqual(cookie_domain_from_host("www.nationalarchives.gov.uk"), ".nationalarchives.gov.uk")
        self.assertEqual(cookie_domain_from_host("caselaw.nationalarchives.gov.uk"), ".nationalarchives.gov.uk")
