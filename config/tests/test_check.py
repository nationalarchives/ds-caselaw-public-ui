from django.test import TestCase, override_settings


class TestCheckView(TestCase):
    @override_settings(BUILD_TIMESTAMP="2026-12-10T15:00:00Z")
    def test_check_returns_build_timestamp(self):
        response = self.client.get("/check")

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "OK"
        assert data["build_timestamp"] == "2026-12-10T15:00:00Z"
        assert set(data["document_cache"].keys()) == {"hits", "misses", "current_size", "max_size"}
        assert "no-store" in response.headers["Cache-Control"]
        assert "max-age=0" in response.headers["Cache-Control"]
