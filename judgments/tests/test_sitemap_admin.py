from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from judgments.models.sitemap import Sitemap


class TestSitemapAdmin(TestCase):
    def setUp(self):
        superuser = get_user_model().objects.create_superuser(
            username="admin", email="admin@example.com", password=None
        )
        self.client.force_login(superuser)

    def test_changelist_lists_stored_sitemaps(self):
        Sitemap.objects.create(
            court_param="uksc", year=2024, month=None, items=[{"slug": "uksc/2024/1", "lastmod": "2024-01-01"}]
        )

        response = self.client.get(reverse("admin:judgments_sitemap_changelist"))

        assert response.status_code == 200
        self.assertContains(response, "uksc")

    def test_sitemaps_cannot_be_added_by_hand(self):
        response = self.client.get(reverse("admin:judgments_sitemap_add"))

        assert response.status_code == 403
