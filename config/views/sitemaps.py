from typing import Any

from django.http import Http404
from django.urls import reverse
from django.utils.cache import patch_cache_control
from django.views.generic.base import TemplateView

from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap

SITEMAP_CACHE_MAX_AGE = 12 * 60 * 60


class SitemapBaseView(TemplateView):
    content_type = "application/xml"
    cache_max_age = SITEMAP_CACHE_MAX_AGE

    def dispatch(self, request, *args, **kwargs):
        response = super().dispatch(request, *args, **kwargs)
        patch_cache_control(response, max_age=self.cache_max_age, public=True)
        return response


class SitemapIndexView(SitemapBaseView):
    template_name = "sitemaps/index.xml"

    def get_context_data(self, **kwargs) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)

        map_url_names = [
            "sitemap_static",
            "sitemap_courts",
        ]

        context["maps"] = [self.request.build_absolute_uri(reverse(map_name)) for map_name in map_url_names]

        for court_param, year, month in Sitemap.objects.values_list("court_param", "year", "month"):
            if month is not None:
                url = reverse("sitemap_court_month", kwargs={"code": court_param, "year": year, "month": month})
            else:
                url = reverse("sitemap_court", kwargs={"code": court_param, "year": year})
            context["maps"].append(self.request.build_absolute_uri(url))

        return context


class SitemapStaticView(SitemapBaseView):
    template_name = "sitemaps/sitemap.xml"
    url_names = [
        "home",
        # Understanding case law
        "understanding_case_law",
        "reading_judgments",
        "understanding_judgments_and_decisions",
        # Search and browse
        "search_and_browse",
        "advanced_search",
        "courts_and_tribunals",
        # About this service
        "about_this_service",
        "what_we_provide",
        "courts_and_coverage",
        "publishing_policy",
        # Permissions and licensing
        "permissions_and_licensing",
        "open_justice_licence_v2",
        "open_justice_licence_v1",
        "what_you_can_do_freely",
        "when_you_need_permission",
        "how_to_get_permission",
        "legal_framework",
        # Help and support
        "help_and_support",
        "search_tips",
        "contact_us",
        "feedback",
        # Footer
        "terms_of_use",
        "privacy_notice",
        "accessibility_statement",
        "apply_for_a_licence",
        "user_research",
    ]

    def get_context_data(self, **kwargs) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)

        context["items"] = [{"url": self.request.build_absolute_uri(reverse(url))} for url in self.url_names]
        return context


class SitemapCourtsView(SitemapBaseView):
    template_name = "sitemaps/sitemap.xml"

    def get_context_data(self, **kwargs) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)

        context["items"] = [
            {"url": self.request.build_absolute_uri(reverse("court_or_tribunal", kwargs={"param": court.param}))}
            for court in CourtDates.objects.all()
        ]

        return context


class SitemapCourtView(SitemapBaseView):
    template_name = "sitemaps/sitemap.xml"

    def get_context_data(self, **kwargs) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)

        court_param = self.kwargs.get("code")
        year = self.kwargs.get("year")
        month = self.kwargs.get("month")

        try:
            sitemap = Sitemap.objects.get(court_param=court_param, year=year, month=month)
        except Sitemap.DoesNotExist:
            raise Http404()

        context["items"] = [
            {
                "url": self.request.build_absolute_uri("/" + item["slug"]),
                "lastmod": item["lastmod"],
            }
            for item in sitemap.items
        ]

        return context
