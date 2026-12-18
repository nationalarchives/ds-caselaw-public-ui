import tempfile
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase, override_settings

from judgments.inline_scripts import _built_inline_script, inline_script, inline_script_static_path

ENTRY = "javascript/search_scope_restore.inline.ts"


def _built_mode_settings(static_dir: str):
    return override_settings(
        STATICFILES_DIRS=[static_dir],
        DJANGO_VITE={"default": {**settings.DJANGO_VITE["default"], "dev_mode": False}},
    )


class TestInlineScriptStaticPath(SimpleTestCase):
    def test_maps_entry_to_built_file(self):
        assert inline_script_static_path(ENTRY) == "inline/search_scope_restore.js"

    def test_rejects_entries_without_inline_suffix(self):
        with self.assertRaises(ValueError):
            inline_script_static_path("javascript/search_scope_preference.ts")


class TestInlineScriptDevMode(SimpleTestCase):
    def test_loads_entry_as_module_from_vite_dev_server(self):
        html = str(inline_script(ENTRY))
        assert 'type="module"' in html
        assert ENTRY in html


class TestInlineScriptBuiltMode(SimpleTestCase):
    def setUp(self):
        _built_inline_script.cache_clear()
        self.addCleanup(_built_inline_script.cache_clear)
        self.static_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.static_dir.cleanup)
        (Path(self.static_dir.name) / "inline").mkdir()

    def write_built_script(self, source: str) -> None:
        (Path(self.static_dir.name) / "inline" / "search_scope_restore.js").write_text(source)

    def test_inlines_built_script(self):
        self.write_built_script('(function(){document.documentElement.dataset.x="a<b"})();\n')
        with _built_mode_settings(self.static_dir.name):
            html = str(inline_script(ENTRY))
        assert html == '<script>(function(){document.documentElement.dataset.x="a<b"})();</script>'

    def test_raises_when_script_has_not_been_built(self):
        with _built_mode_settings(self.static_dir.name), self.assertRaises(ImproperlyConfigured):
            inline_script(ENTRY)

    def test_refuses_a_script_that_would_close_the_element(self):
        self.write_built_script('console.log("</SCRIPT>");')
        with _built_mode_settings(self.static_dir.name), self.assertRaises(ImproperlyConfigured):
            inline_script(ENTRY)
