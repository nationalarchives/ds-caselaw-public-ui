import json
from urllib.parse import quote

from django.test import TestCase, override_settings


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
    def test_etag_varies_with_cookie_consent(self):
        initial = self.client.get("/about-this-service")
        initial_etag = initial.headers["ETag"]

        self.client.cookies["cookies_policy"] = quote(json.dumps({"usage": True}))
        with_consent = self.client.get("/about-this-service", HTTP_IF_NONE_MATCH=initial_etag)
        assert with_consent.status_code == 200
        assert with_consent.headers["ETag"] != initial_etag

    def test_etag_changes_with_build_timestamp(self):
        with override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z"):
            etag_first = self.client.get("/about-this-service").headers["ETag"]
        with override_settings(BUILD_TIMESTAMP="2026-12-11T15:00:00Z"):
            etag_second = self.client.get("/about-this-service").headers["ETag"]

        assert etag_first != etag_second

    def test_dynamic_subclasses_do_not_get_build_etag(self):
        for url in ("/search/advanced", "/about-this-service/courts-and-coverage"):
            response = self.client.get(url)
            assert response.status_code == 200
            assert "ETag" not in response.headers
