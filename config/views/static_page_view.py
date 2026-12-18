import hashlib

from django.conf import settings
from django.utils.cache import patch_vary_headers
from django.views.decorators.http import etag

from config.views.template_view_with_context import TemplateViewWithContext
from judgments.context_processors import cookie_consent


class StaticPageView(TemplateViewWithContext):
    """
    A content page whose HTML only changes when the site is deployed.

    Responses carry an ETag derived from the build, the full request URI and the
    visitor's analytics consent, so a matching If-None-Match returns 304 Not Modified
    without rendering. Consent is part of the ETag (and `Vary: Cookie` is always set)
    because the base layout only includes GTM when consent has been given.

    Don't use this for pages that render anything else that can change between
    deploys, such as database or API content.
    """

    def get_etag(self, request, *args, **kwargs) -> str:
        show_gtm = cookie_consent(request)["showGTM"]
        key = f"{settings.BUILD_TIMESTAMP}:{request.build_absolute_uri()}:{show_gtm}"
        return hashlib.sha256(key.encode()).hexdigest()

    def dispatch(self, request, *args, **kwargs):
        # Without a real build timestamp (local development, non-Docker deploys) the
        # ETag wouldn't change when templates do, so serve the page normally.
        if settings.DEBUG or settings.BUILD_TIMESTAMP == "unknown":
            response = super().dispatch(request, *args, **kwargs)
        else:
            response = etag(self.get_etag)(super().dispatch)(request, *args, **kwargs)
        patch_vary_headers(response, ("Cookie",))
        return response
