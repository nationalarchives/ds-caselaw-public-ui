import datetime
from collections import defaultdict

from caselawclient.Client import MarklogicResourceNotFoundError
from caselawclient.client_helpers.search_helpers import (
    search_judgments_and_parse_response,
)
from caselawclient.responses.search_response import SearchResponse
from caselawclient.responses.search_result import SearchResult
from caselawclient.search_parameters import SearchParameters
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q

from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap
from judgments.utils import api_client
from judgments.utils.timezones import as_utc_datetime

DEFAULT_MONTHLY_THRESHOLD = 1000
DEFAULT_PAGE_SIZE = 1000


def _results_without_metadata(search_response: SearchResponse) -> list[SearchResult]:
    # SearchResponse.results triggers a second MarkLogic request for document
    # properties (editor fields and title metadata) that sitemaps never use.
    result_nodes = search_response.node.xpath(
        "//search:response/search:result",
        namespaces=search_response.NAMESPACES,
    )
    return [SearchResult(node, search_response.client) for node in result_nodes]


def _serialize_result(result: SearchResult) -> dict[str, str]:
    return {
        "slug": result.slug,
        "lastmod": as_utc_datetime(result.transformation_date).date().isoformat(),
    }


class Command(BaseCommand):
    help = "Pre-generates court sitemaps in the database"

    def add_arguments(self, parser):
        parser.add_argument(
            "--monthly-threshold",
            type=int,
            default=DEFAULT_MONTHLY_THRESHOLD,
            help=(
                "Split a court-year into monthly sitemaps when it has more than this many items "
                f"(default: {DEFAULT_MONTHLY_THRESHOLD})"
            ),
        )
        parser.add_argument(
            "--page-size",
            type=int,
            default=DEFAULT_PAGE_SIZE,
            help=f"Number of search results to fetch per MarkLogic request (default: {DEFAULT_PAGE_SIZE})",
        )

    def handle(self, *args, **options):
        monthly_threshold: int = options["monthly_threshold"]
        page_size: int = options["page_size"]
        if page_size < 1:
            raise CommandError("--page-size must be at least 1")

        court_dates = list(CourtDates.objects.all())

        if not court_dates:
            raise CommandError("No court date ranges in the database; run recalculate_court_dates first")

        had_errors = False
        court_years = 0
        for court in court_dates:
            for year in range(court.start_year, court.end_year + 1):
                court_years += 1
                ok = self._generate_court_year(court.param, year, monthly_threshold, page_size)
                if not ok:
                    had_errors = True

        if had_errors:
            raise CommandError(
                "Some court-years failed to generate and their previous sitemaps were kept; see errors above"
            )

        self._prune_outside_court_ranges(court_dates)
        self.stdout.write(self.style.SUCCESS(f"Generated sitemaps for {court_years} court-years"))

    def _prune_outside_court_ranges(self, court_dates: list[CourtDates]) -> None:
        valid_court_years = {
            (court.param, year) for court in court_dates for year in range(court.start_year, court.end_year + 1)
        }
        stored_court_years = Sitemap.objects.values_list("id", "court_param", "year")
        stale_ids = [
            sitemap_id
            for sitemap_id, court_param, year in stored_court_years
            if (court_param, year) not in valid_court_years
        ]
        Sitemap.objects.filter(id__in=stale_ids).delete()

    def _fetch_court_year_results(self, court_param: str, year: int, page_size: int) -> list[SearchResult]:
        results: list[SearchResult] = []
        page = 1
        date_from = datetime.date(year=year, month=1, day=1).strftime("%Y-%m-%d")
        date_to = datetime.date(year=year, month=12, day=31).strftime("%Y-%m-%d")

        while True:
            search_parameters = SearchParameters(
                court=court_param,
                date_from=date_from,
                date_to=date_to,
                order="-date",
                page=page,
                page_size=page_size,
            )
            search_response = search_judgments_and_parse_response(api_client, search_parameters)
            page_results = _results_without_metadata(search_response)
            results.extend(page_results)
            if not page_results or len(results) >= search_response.total or len(page_results) < page_size:
                break
            page += 1

        return results

    def _generate_court_year(self, court_param: str, year: int, monthly_threshold: int, page_size: int) -> bool:
        try:
            results = self._fetch_court_year_results(court_param, year, page_size)
        except MarklogicResourceNotFoundError:
            self.stderr.write(self.style.WARNING(f"No resource found for {court_param} {year}; skipping"))
            return False
        except Exception as exc:  # noqa: BLE001
            self.stderr.write(self.style.ERROR(f"Error fetching {court_param} {year}: {exc}"))
            return False

        with transaction.atomic():
            if not results:
                Sitemap.objects.filter(court_param=court_param, year=year).delete()
                self.stdout.write(f"{court_param} {year}: 0 items (removed)")
                return True

            if len(results) <= monthly_threshold:
                items = [_serialize_result(result) for result in results]
                Sitemap.objects.update_or_create(
                    court_param=court_param,
                    year=year,
                    month=None,
                    defaults={"items": items},
                )
                Sitemap.objects.filter(court_param=court_param, year=year, month__isnull=False).delete()
                self.stdout.write(f"{court_param} {year}: {len(items)} items (yearly)")
                return True

            items_by_month: dict[int, list[dict[str, str]]] = defaultdict(list)
            for result in results:
                month = result.date.month if result.date else 1
                items_by_month[month].append(_serialize_result(result))

            for month, items in items_by_month.items():
                Sitemap.objects.update_or_create(
                    court_param=court_param,
                    year=year,
                    month=month,
                    defaults={"items": items},
                )

            Sitemap.objects.filter(court_param=court_param, year=year).filter(
                Q(month__isnull=True) | ~Q(month__in=items_by_month.keys())
            ).delete()
            self.stdout.write(
                f"{court_param} {year}: {len(results)} items across {len(items_by_month)} monthly sitemaps"
            )
            return True
