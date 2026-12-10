from django.contrib import admin

from judgments.models.court_dates import CourtDates
from judgments.models.sitemap import Sitemap


@admin.register(CourtDates)
class CourtDatesAdmin(admin.ModelAdmin):
    pass


@admin.register(Sitemap)
class SitemapAdmin(admin.ModelAdmin):
    list_display = ["court_param", "year", "month", "item_count", "generated_at"]
    list_filter = ["year"]
    search_fields = ["court_param"]
    readonly_fields = ["court_param", "year", "month", "items", "generated_at"]

    def has_add_permission(self, request):
        return False

    @admin.display(description="items")
    def item_count(self, obj):
        return len(obj.items)
