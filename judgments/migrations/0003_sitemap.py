from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("judgments", "0002_alter_courtdates_options"),
    ]

    operations = [
        migrations.CreateModel(
            name="Sitemap",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("court_param", models.CharField(max_length=64)),
                ("year", models.IntegerField()),
                ("month", models.IntegerField(blank=True, null=True)),
                ("items", models.JSONField(default=list)),
                ("generated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ["court_param", "year", "month"],
            },
        ),
        migrations.AddConstraint(
            model_name="sitemap",
            constraint=models.UniqueConstraint(
                fields=("court_param", "year", "month"),
                name="unique_sitemap_court_year_month",
            ),
        ),
        migrations.AddConstraint(
            model_name="sitemap",
            constraint=models.UniqueConstraint(
                condition=models.Q(("month__isnull", True)),
                fields=("court_param", "year"),
                name="unique_sitemap_court_year_when_no_month",
            ),
        ),
    ]
