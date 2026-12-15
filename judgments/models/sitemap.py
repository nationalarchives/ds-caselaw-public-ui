from django.db import models


class Sitemap(models.Model):
    court_param = models.CharField(max_length=64)
    year = models.IntegerField()
    month = models.IntegerField(null=True, blank=True)
    items = models.JSONField(default=list)
    generated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["court_param", "year", "month"],
                name="unique_sitemap_court_year_month",
            ),
            models.UniqueConstraint(
                fields=["court_param", "year"],
                condition=models.Q(month__isnull=True),
                name="unique_sitemap_court_year_when_no_month",
            ),
        ]
        ordering = ["court_param", "year", "month"]

    def __str__(self) -> str:
        if self.month is not None:
            return f"{self.court_param} ({self.year}-{self.month:02d})"
        return f"{self.court_param} ({self.year})"
