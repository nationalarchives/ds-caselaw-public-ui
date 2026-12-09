from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse

from config.views.sitemaps import SITEMAP_CACHE_MAX_AGE, SitemapStaticView
from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap
from judgments.tests.fixture_data import FakeSearchResponse


class TestSitemaps(TestCase):
    def setUp(self):
        CourtDates.objects.create(param="testcourt", start_year=2023, end_year=2025)
        CourtDates.objects.create(param="testcourt/b", start_year=2025, end_year=2025)
        Sitemap.objects.create(
            court_param="testcourt",
            year=2023,
            month=None,
            items=[{"slug": "test/2023/1", "lastmod": "2023-06-01"}],
        )
        Sitemap.objects.create(
            court_param="testcourt",
            year=2025,
            month=1,
            items=[{"slug": "test/2025/1", "lastmod": "2025-01-15"}],
        )
        Sitemap.objects.create(
            court_param="testcourt/b",
            year=2025,
            month=None,
            items=[
                {"slug": "test/2025/123", "lastmod": "2025-01-01"},
                {"slug": "test/2025/456", "lastmod": "2025-02-02"},
            ],
        )

    def test_sitemap_index_returns_expected_values(self):
        response = self.client.get("/sitemap.xml")

        assert response.status_code == 200
        assert response.headers["Cache-Control"] == f"max-age={SITEMAP_CACHE_MAX_AGE}, public"

        self.assertContains(response, "sitemap-static.xml")
        self.assertContains(response, "sitemap-courts.xml")
        self.assertContains(response, "sitemap-court-testcourt-2023.xml")
        self.assertNotContains(response, "sitemap-court-testcourt-2024.xml")
        self.assertContains(response, "sitemap-court-testcourt-2025-1.xml")
        self.assertContains(response, "sitemap-court-testcourt/b-2025.xml")

    def test_sitemap_static(self):
        response = self.client.get("/sitemap-static.xml")

        assert response.status_code == 200
        assert response.headers["Cache-Control"] == f"max-age={SITEMAP_CACHE_MAX_AGE}, public"

    def test_sitemap_courts(self):
        response = self.client.get("/sitemap-courts.xml")

        assert response.status_code == 200
        assert response.headers["Cache-Control"] == f"max-age={SITEMAP_CACHE_MAX_AGE}, public"

        self.assertContains(response, "courts-and-tribunals/testcourt")
        self.assertContains(response, "courts-and-tribunals/testcourt/b")

    def test_sitemap_court_year(self):
        response = self.client.get("/sitemap-court-testcourt/b-2025.xml")

        assert response.status_code == 200
        assert response.headers["Cache-Control"] == f"max-age={SITEMAP_CACHE_MAX_AGE}, public"

        self.assertContains(response, "/test/2025/123")
        self.assertContains(response, "2025-01-01")
        self.assertContains(response, "/test/2025/456")
        self.assertContains(response, "2025-02-02")

    def test_sitemap_court_month(self):
        Sitemap.objects.create(
            court_param="testcourt/b",
            year=2025,
            month=3,
            items=[{"slug": "test/2025/789", "lastmod": "2025-03-10"}],
        )

        response = self.client.get("/sitemap-court-testcourt/b-2025-3.xml")

        assert response.status_code == 200
        self.assertContains(response, "/test/2025/789")
        self.assertContains(response, "2025-03-10")

    def test_sitemap_court_missing_returns_404(self):
        response = self.client.get("/sitemap-court-testcourt-2024.xml")
        assert response.status_code == 404

        response = self.client.get("/sitemap-court-testcourt-2025-2.xml")
        assert response.status_code == 404

    @patch("config.views.courts.api_client")
    @patch("judgments.templatetags.court_utils.search_judgments_and_parse_response")
    @patch("judgments.views.index.search_judgments_and_parse_response")
    def test_static_sitemaps_do_not_redirect(
        self, mock_search_judgments_index, mock_search_judgments_template, mock_api_client
    ):
        """Test that all static page URL names in the sitemap resolve with status 200, and do not redirect or 404."""
        mock_search_judgments_index.return_value = FakeSearchResponse()
        mock_search_judgments_template.return_value = FakeSearchResponse()
        mock_api_client.get_courts_with_document_count.return_value = {}
        for url_name in SitemapStaticView.url_names:
            with self.subTest(url_name=url_name):
                url = reverse(url_name)
                response = self.client.get(url)
                self.assertEqual(
                    response.status_code,
                    200,
                    f"URL name '{url_name}' resolved to '{url}' but returned status {response.status_code}",
                )
