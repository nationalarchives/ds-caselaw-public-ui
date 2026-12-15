from io import StringIO
from unittest.mock import MagicMock, patch

from caselawclient.Client import MarklogicResourceNotFoundError
from caselawclient.responses.search_response import SearchResponse
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from lxml import etree

from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap


def _make_response(
    items: list[tuple[str, str, str]],
    *,
    total: int | None = None,
    client: MagicMock | None = None,
) -> SearchResponse:
    """Build a real SearchResponse XML tree from (ncn, decision_date, transformation_date) tuples."""
    response_total = len(items) if total is None else total
    result_xml = []
    for index, (ncn, decision_date, transformation_date) in enumerate(items, start=1):
        result_xml.append(
            f"""
            <search:result index="{index}" uri="/d-{index}.xml">
              <search:extracted kind="element">
                <FRBRdate date="{decision_date}" name="decision" xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0"/>
                <FRBRdate date="{transformation_date}" name="transform" xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0"/>
              </search:extracted>
              <search:extracted kind="identifiers">
                <identifiers>
                  <identifier>
                    <namespace>ukncn</namespace>
                    <uuid>id-{index}</uuid>
                    <value>{ncn}</value>
                    <deprecated>false</deprecated>
                  </identifier>
                </identifiers>
              </search:extracted>
            </search:result>
            """
        )

    xml = (
        f'<search:response total="{response_total}" xmlns:search="http://marklogic.com/appservices/search">'
        f"{''.join(result_xml)}"
        "</search:response>"
    )
    mock_client = client if client is not None else MagicMock()
    return SearchResponse(etree.fromstring(xml.encode()), mock_client)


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
        assert mock_search.call_args.args[1].page_size == 1000

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_sparse_court_year_collapses_into_yearly_sitemap_without_fetching_properties(self, mock_search):
        CourtDates.objects.create(param="uksc", start_year=2024, end_year=2024)
        Sitemap.objects.create(court_param="uksc", year=2024, month=1, items=[{"slug": "old", "lastmod": "2024-01-01"}])
        mock_client = MagicMock()
        mock_search.return_value = _make_response(
            [
                ("[2024] UKSC 1", "2024-01-10", "2024-01-11T12:00:00"),
                ("[2024] UKSC 2", "2024-06-05", "2024-06-06T09:30:00"),
            ],
            client=mock_client,
        )

        call_command("generate_sitemaps", "--monthly-threshold", "10", stdout=StringIO())

        mock_client.get_properties_for_search_results.assert_not_called()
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
                ("[2025] EWHC 1 (Ch)", "2025-01-05", "2025-01-06T10:00:00"),
                ("[2025] EWHC 2 (Ch)", "2025-01-20", "2025-01-21T10:00:00"),
                ("[2025] EWHC 3 (Ch)", "2025-03-12", "2025-03-13T10:00:00"),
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
            _make_response([("[2025] UKSC 1", "2025-02-01", "2025-02-02T10:00:00")]),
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
                    ("[2003] EWCA Civ 1", "2003-01-10", "2003-01-11T12:00:00"),
                    ("[2003] EWCA Civ 2", "2003-02-10", "2003-02-11T12:00:00"),
                ],
                total=3,
            ),
            _make_response(
                [
                    ("[2003] EWCA Civ 3", "2003-03-10", "2003-03-11T12:00:00"),
                ],
                total=3,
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
    def test_stops_paginating_when_total_is_exact_multiple_of_page_size(self, mock_search):
        CourtDates.objects.create(param="ewca/civ", start_year=2003, end_year=2003)
        mock_search.return_value = _make_response(
            [
                ("[2003] EWCA Civ 1", "2003-01-10", "2003-01-11T12:00:00"),
                ("[2003] EWCA Civ 2", "2003-02-10", "2003-02-11T12:00:00"),
            ],
            total=2,
        )

        call_command("generate_sitemaps", "--page-size", "2", stdout=StringIO())

        assert mock_search.call_count == 1

    @patch("judgments.management.commands.generate_sitemaps.search_judgments_and_parse_response")
    def test_timeout_preserves_existing_sitemap_and_continues(self, mock_search):
        CourtDates.objects.create(param="ewca/civ", start_year=2003, end_year=2004)
        Sitemap.objects.create(
            court_param="ewca/civ",
            year=2003,
            month=None,
            items=[{"slug": "ewca/civ/2003/existing", "lastmod": "2003-01-01"}],
        )
        mock_search.side_effect = [
            TimeoutError("timed out"),
            _make_response([("[2004] EWCA Civ 1", "2004-01-05", "2004-01-06T10:00:00")]),
        ]

        with self.assertRaises(CommandError):
            call_command("generate_sitemaps", stdout=StringIO(), stderr=StringIO())

        existing = Sitemap.objects.get(court_param="ewca/civ", year=2003, month=None)
        assert existing.items == [{"slug": "ewca/civ/2003/existing", "lastmod": "2003-01-01"}]
        created = Sitemap.objects.get(court_param="ewca/civ", year=2004, month=None)
        assert created.items == [{"slug": "ewca/civ/2004/1", "lastmod": "2004-01-06"}]
