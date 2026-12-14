import json
from urllib.parse import unquote

from django.http.request import split_domain_port

from config.settings.base import env


def cookie_domain_from_host(host):
    hostname, _port = split_domain_port(host or "")
    hostname = hostname.lower().rstrip(".").strip("[]")
    hostname_parts = [part for part in hostname.split(".") if part]

    if not hostname or len(hostname_parts) == 1 or ":" in hostname or all(part.isdigit() for part in hostname_parts):
        return hostname

    root_domain_part_count = 3 if len(hostname_parts[-1]) == 2 else 2
    return f".{'.'.join(hostname_parts[-root_domain_part_count:])}"


def _usage_accepted(cookie_value):
    try:
        preferences = json.loads(unquote(cookie_value))
    except json.JSONDecodeError:
        return False
    return isinstance(preferences, dict) and preferences.get("usage") is True


def _cookie_count(request, name):
    return sum(chunk.split("=", 1)[0].strip() == name for chunk in request.META.get("HTTP_COOKIE", "").split(";"))


def cookie_consent(request):
    # One copy is stale and we can't tell which; consent_cookie_cleanup.ts removes it in the browser
    if _cookie_count(request, "cookie_preferences") > 1:
        return {"showGTM": False}

    # The cookie banner writes a default cookie_preferences before the user has chosen
    if request.COOKIES.get("cookie_preferences_set") == "true":
        return {"showGTM": _usage_accepted(request.COOKIES.get("cookie_preferences", ""))}

    return {"showGTM": _usage_accepted(request.COOKIES.get("cookies_policy", ""))}


def cookie_settings(request):
    return {"cookie_domain": cookie_domain_from_host(request.get_host())}


def environment(request):
    return {"environment": env("ROLLBAR_ENV", None)}
