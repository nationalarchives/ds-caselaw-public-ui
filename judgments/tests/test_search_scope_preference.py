from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from lxml import html

from judgments.tests.fixture_data import FakeSearchResponse


class TestSearchScopePreference(TestCase):
    @patch("judgments.views.index.cached_recent_judgments")
    def test_homepage_search_form_uses_get_with_default_scope(self, mock_recent):
        mock_recent.return_value = FakeSearchResponse()
        self.client.cookies["search_scope_preference"] = "higher_courts"

        response = self.client.get(reverse("home"))
        assert response.status_code == 200
        assert "search_scope_preference" not in response.cookies

        document = html.fromstring(response.content)
        assert document.xpath('//form[@id="analytics-search-form"]/@method') == ["get"]
        assert document.xpath('//input[@name="csrfmiddlewaretoken"]') == []
        assert document.xpath('//input[@name="scope"][@value="all_courts"][@checked]')

    @patch("judgments.views.search.results.search_judgments_and_parse_response")
    def test_search_accepts_both_default_homepage_scope_submissions(self, mock_search):
        mock_search.return_value = FakeSearchResponse()

        for query_params in (
            {"query": ""},
            {"query": "", "scope": "all_courts"},
        ):
            with self.subTest(query_params=query_params):
                response = self.client.get(reverse("search"), query_params)
                assert response.status_code == 200
