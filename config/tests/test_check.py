from django.test import TestCase, override_settings


class TestCheckView(TestCase):
    @override_settings(GIT_SHA="abc1234")
    def test_check_returns_git_sha(self):
        response = self.client.get("/check")

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "OK"
        assert data["git_sha"] == "abc1234"
        assert set(data["document_cache"].keys()) == {"hits", "misses", "current_size", "max_size"}
        assert "no-store" in response.headers["Cache-Control"]
        assert "max-age=0" in response.headers["Cache-Control"]
