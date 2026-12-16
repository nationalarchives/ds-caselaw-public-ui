"""
Inline scripts: JavaScript that has to run while the page is still being parsed.

Scripts loaded through ``vite_asset`` are ES modules, which browsers always defer
until parsing has finished. For the few behaviours that cannot wait that long, the
TypeScript source lives in ``ds_judgements_public_ui/javascript/<name>.inline.ts``
like any other module (so it is typechecked and tested), ``npm run build`` compiles it
to a standalone classic script at ``static/inline/<name>.js``, and ``inline_script``
writes that file's contents into the page.

Under the Vite dev server (and in the Django tests, which run without built assets)
the entry is loaded as a normal module instead, so it runs later than in production.
"""

from functools import lru_cache
from pathlib import PurePosixPath

from django.conf import settings
from django.contrib.staticfiles import finders
from django.core.exceptions import ImproperlyConfigured
from django_vite.templatetags.django_vite import vite_asset
from markupsafe import Markup

INLINE_ENTRY_SUFFIX = ".inline.ts"
INLINE_OUTPUT_DIR = "inline"


def _vite_dev_mode() -> bool:
    return bool(settings.DJANGO_VITE["default"].get("dev_mode", False))


def inline_script_static_path(entry: str) -> str:
    """Map ``javascript/<name>.inline.ts`` to the built ``inline/<name>.js``."""
    filename = PurePosixPath(entry).name
    if not filename.endswith(INLINE_ENTRY_SUFFIX):
        raise ValueError(f"Inline script entries must be named <name>{INLINE_ENTRY_SUFFIX}, got {entry!r}")
    return f"{INLINE_OUTPUT_DIR}/{filename.removesuffix(INLINE_ENTRY_SUFFIX)}.js"


@lru_cache(maxsize=16)
def _built_inline_script(entry: str) -> Markup:
    static_path = inline_script_static_path(entry)
    absolute_path = finders.find(static_path)
    if not absolute_path:
        raise ImproperlyConfigured(
            f"Inline script {static_path!r} for {entry!r} has not been built: run `npm run build`."
        )

    with open(absolute_path, encoding="utf-8") as script_file:
        source = script_file.read().strip()

    # The source is our own build output, but a closing tag would end the element early.
    if "</script" in source.lower():
        raise ImproperlyConfigured(f"Inline script {static_path!r} contains a closing </script> tag.")

    return Markup("<script>{}</script>").format(Markup(source))  # noqa: S704 XSS [our own build output, checked above]


def inline_script(entry: str) -> str:
    """Render ``entry`` (relative to the Vite root) as an inline, parser-blocking script."""
    if _vite_dev_mode():
        return vite_asset(entry)  # already marked safe by django-vite
    return _built_inline_script(entry)
