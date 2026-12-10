from datetime import date
from io import StringIO
from unittest.mock import patch

from caselawclient.Client import MarklogicResourceNotFoundError
from caselawclient.factories import SearchResultFactory
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap
from judgments.tests.fixture_data import FakeSearchResponseBaseClass


def _make_response(results):
    class Response(FakeSearchResponseBaseClass):
        pass

    Response.results = results
    return Response()


class TestGenerateSitemaps(TestCase):
    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_empty_court_year_is_omitted_and_stale_row_removed(self, mock_search):
        CourtDates.objects.create(param="uksc", start_year=2024, end_year=2024)
        Sitemap.objects.create(
            court_param="uksc", year=2024, month=None, items=[{"slug": "old", "lastmod": "2024-01-01"}]
        )
        mock_search.return_value = _make_response([])

        call_command("generate_sitemaps", stdout=StringIO())

        assert not Sitemap.objects.filter(court_param="uksc", year=2024).exists()

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_sparse_court_year_collapses_into_yearly_sitemap(self, mock_search):
        CourtDates.objects.create(param="uksc", start_year=2024, end_year=2024)
        Sitemap.objects.create(court_param="uksc", year=2024, month=1, items=[{"slug": "old", "lastmod": "2024-01-01"}])
        mock_search.return_value = _make_response(
            [
                SearchResultFactory.build(
                    slug="uksc/2024/1",
                    date=date(2024, 1, 10),
                    transformation_date="2024-01-11T12:00:00",
                ),
                SearchResultFactory.build(
                    slug="uksc/2024/2",
                    date=date(2024, 6, 5),
                    transformation_date="2024-06-06T09:30:00",
                ),
            ]
        )

        call_command("generate_sitemaps", "--monthly-threshold", "10", stdout=StringIO())

        sitemaps = list(Sitemap.objects.filter(court_param="uksc", year=2024))
        assert len(sitemaps) == 1
        assert sitemaps[0].month is None
        assert sitemaps[0].items == [
            {"slug": "uksc/2024/1", "lastmod": "2024-01-11"},
            {"slug": "uksc/2024/2", "lastmod": "2024-06-06"},
        ]

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_busy_court_year_splits_into_monthly_sitemaps(self, mock_search):
        CourtDates.objects.create(param="ewhc/ch", start_year=2025, end_year=2025)
        Sitemap.objects.create(
            court_param="ewhc/ch", year=2025, month=None, items=[{"slug": "old", "lastmod": "2025-01-01"}]
        )
        Sitemap.objects.create(
            court_param="ewhc/ch", year=2025, month=2, items=[{"slug": "old", "lastmod": "2025-02-01"}]
        )
        mock_search.return_value = _make_response(
            [
                SearchResultFactory.build(
                    slug="ewhc/ch/2025/1",
                    date=date(2025, 1, 5),
                    transformation_date="2025-01-06T10:00:00",
                ),
                SearchResultFactory.build(
                    slug="ewhc/ch/2025/2",
                    date=date(2025, 1, 20),
                    transformation_date="2025-01-21T10:00:00",
                ),
                SearchResultFactory.build(
                    slug="ewhc/ch/2025/3",
                    date=date(2025, 3, 12),
                    transformation_date="2025-03-13T10:00:00",
                ),
            ]
        )

        call_command("generate_sitemaps", "--monthly-threshold", "2", stdout=StringIO())

        sitemaps = {s.month: s.items for s in Sitemap.objects.filter(court_param="ewhc/ch", year=2025)}
        assert set(sitemaps.keys()) == {1, 3}
        assert len(sitemaps[1]) == 2
        assert sitemaps[3] == [{"slug": "ewhc/ch/2025/3", "lastmod": "2025-03-13"}]

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_error_preserves_existing_sitemap_and_continues(self, mock_search):
        CourtDates.objects.create(param="uksc", start_year=2024, end_year=2025)
        Sitemap.objects.create(
            court_param="uksc",
            year=2024,
            month=None,
            items=[{"slug": "uksc/2024/existing", "lastmod": "2024-01-01"}],
        )
        mock_search.side_effect = [
            MarklogicResourceNotFoundError("not found"),
            _make_response(
                [
                    SearchResultFactory.build(
                        slug="uksc/2025/1",
                        date=date(2025, 2, 1),
                        transformation_date="2025-02-02T10:00:00",
                    )
                ]
            ),
        ]

        with self.assertRaises(CommandError):
            call_command("generate_sitemaps", stdout=StringIO(), stderr=StringIO())

        existing = Sitemap.objects.get(court_param="uksc", year=2024, month=None)
        assert existing.items == [{"slug": "uksc/2024/existing", "lastmod": "2024-01-01"}]
        created = Sitemap.objects.get(court_param="uksc", year=2025, month=None)
        assert created.items == [{"slug": "uksc/2025/1", "lastmod": "2025-02-02"}]

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_no_court_dates_fails_without_pruning_existing_sitemaps(self, mock_search):
        Sitemap.objects.create(
            court_param="uksc", year=2024, month=None, items=[{"slug": "x", "lastmod": "2024-01-01"}]
        )

        with self.assertRaises(CommandError):
            call_command("generate_sitemaps", stdout=StringIO(), stderr=StringIO())

        assert Sitemap.objects.filter(court_param="uksc", year=2024).exists()
        mock_search.assert_not_called()

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_sitemaps_outside_current_court_ranges_are_pruned(self, mock_search):
        CourtDates.objects.create(param="uksc", start_year=2024, end_year=2024)
        Sitemap.objects.create(
            court_param="uksc", year=2023, month=None, items=[{"slug": "x", "lastmod": "2023-01-01"}]
        )
        Sitemap.objects.create(
            court_param="removed", year=2024, month=None, items=[{"slug": "y", "lastmod": "2024-01-01"}]
        )
        mock_search.return_value = _make_response([])

        call_command("generate_sitemaps", stdout=StringIO())

        assert not Sitemap.objects.filter(court_param="uksc", year=2023).exists()
        assert not Sitemap.objects.filter(court_param="removed").exists()

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_paginates_results_across_multiple_pages(self, mock_search):
        CourtDates.objects.create(param="ewca/civ", start_year=2003, end_year=2003)
        mock_search.side_effect = [
            _make_response(
                [
                    SearchResultFactory.build(
                        slug="ewca/civ/2003/1",
                        date=date(2003, 1, 10),
                        transformation_date="2003-01-11T12:00:00",
                    ),
                    SearchResultFactory.build(
                        slug="ewca/civ/2003/2",
                        date=date(2003, 2, 10),
                        transformation_date="2003-02-11T12:00:00",
                    ),
                ]
            ),
            _make_response(
                [
                    SearchResultFactory.build(
                        slug="ewca/civ/2003/3",
                        date=date(2003, 3, 10),
                        transformation_date="2003-03-11T12:00:00",
                    ),
                ]
            ),
        ]

        call_command("generate_sitemaps", "--page-size", "2", stdout=StringIO())

        assert mock_search.call_count == 2
        assert mock_search.call_args_list[0].args[1].page == 1
        assert mock_search.call_args_list[0].args[1].page_size == 2
        assert mock_search.call_args_list[1].args[1].page == 2
        assert mock_search.call_args_list[1].args[1].page_size == 2

        sitemap = Sitemap.objects.get(court_param="ewca/civ", year=2003, month=None)
        assert sitemap.items == [
            {"slug": "ewca/civ/2003/1", "lastmod": "2003-01-11"},
            {"slug": "ewca/civ/2003/2", "lastmod": "2003-02-11"},
            {"slug": "ewca/civ/2003/3", "lastmod": "2003-03-11"},
        ]

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_error_reading_results_property_preserves_existing_sitemap_and_continues(self, mock_search):
        CourtDates.objects.create(param="ewca/civ", start_year=2003, end_year=2004)
        Sitemap.objects.create(
            court_param="ewca/civ",
            year=2003,
            month=None,
            items=[{"slug": "ewca/civ/2003/existing", "lastmod": "2003-01-01"}],
        )

        class FailingResultsResponse(FakeSearchResponseBaseClass):
            @property
            def results(self):
                raise TimeoutError("timed out")

        mock_search.side_effect = [
            FailingResultsResponse(),
            _make_response(
                [
                    SearchResultFactory.build(
                        slug="ewca/civ/2004/1",
                        date=date(2004, 1, 5),
                        transformation_date="2004-01-06T10:00:00",
                    )
                ]
            ),
        ]

        with self.assertRaises(CommandError):
            call_command("generate_sitemaps", stdout=StringIO(), stderr=StringIO())

        existing = Sitemap.objects.get(court_param="ewca/civ", year=2003, month=None)
        assert existing.items == [{"slug": "ewca/civ/2003/existing", "lastmod": "2003-01-01"}]
        created = Sitemap.objects.get(court_param="ewca/civ", year=2004, month=None)
        assert created.items == [{"slug": "ewca/civ/2004/1", "lastmod": "2004-01-06"}]
