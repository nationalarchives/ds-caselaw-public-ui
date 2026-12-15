from unittest.mock import patch

from caselawclient.search_parameters import SearchParameters
from django.test import TestCase
from requests.exceptions import RequestException

from judgments.tests.fixture_data import FakeSearchResponse
from judgments.views.index import cached_recent_judgments


class TestHomepage(TestCase):
    @patch("judgments.views.index.cached_recent_judgments")
    def test_homepage(self, mock_cached_recent_judgments):
        mock_cached_recent_judgments.return_value = FakeSearchResponse()
        response = self.client.get("/")
        mock_cached_recent_judgments.assert_called_once()
        self.assertContains(response, "Judgment v Judgement", html=True)
        assert response.context_data is not None
        assert response.context_data["gtm_data_layer"] == {"page_type": "index"}

        assert response.headers["Link"] == (
            '</sitemap.xml>; rel="sitemap"; type="application/xml", '
            '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", '
            '</atom.xml>; rel="alternate"; type="application/atom+xml"'
        )

    @patch("judgments.views.index.api_client")
    @patch("judgments.views.index.search_judgments_and_parse_response")
    def test_cached_recent_judgments(self, mock_search_judgments_and_parse_response, mock_api_client):
        cached_recent_judgments(123)
        mock_search_judgments_and_parse_response.assert_called_once_with(
            mock_api_client, SearchParameters(order="-date", page_size=6)
        )

    @patch("judgments.views.index.cached_recent_judgments")
    def test_homepage_is_cacheable_without_csrf_cookies(self, mock_cached_recent_judgments):
        """
        The homepage must not set a csrftoken cookie or opt out of caching so that
        visiting / does not fragment caches across the site. Vary: Cookie remains until
        GTM consent gating is moved client-side.
        """
        mock_cached_recent_judgments.return_value = FakeSearchResponse()

        response = self.client.get("/")
        assert response.status_code == 200
        assert "csrftoken" not in response.cookies
        assert "Cookie" in response.headers.get("Vary", "")
        assert response.headers["Cache-Control"] == "max-age=900, public"

    @patch("judgments.views.index.cached_recent_judgments")
    def test_homepage_does_not_cache_when_recent_judgments_fail(self, mock_cached_recent_judgments):
        mock_cached_recent_judgments.side_effect = RequestException("backend unavailable")

        response = self.client.get("/")
        assert response.status_code == 200
        assert response.context_data is not None
        assert response.context_data["judgments"] == []
        cache_control = response.headers.get("Cache-Control", "")
        assert "no-store" in cache_control
        assert "public" not in cache_control

    def test_homepage_rejects_post(self):
        response = self.client.post("/")
        assert response.status_code == 405
