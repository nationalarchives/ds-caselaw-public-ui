import hashlib

from django.conf import settings
from django.urls import reverse
from django.utils.cache import patch_vary_headers
from django.views.decorators.http import etag
from django.views.generic import TemplateView

from judgments.context_processors import cookie_consent
from judgments.utils.gtm_datalayer import GtmPageType, build_gtm_data_layer


class TemplateViewWithContext(TemplateView):
    page_title: str | None = None
    page_canonical_url_name: str | None = None
    page_allow_index: bool = False
    # Optional GTM page_type. Subclasses that need analytics metadata should set this
    # (or assign gtm_data_layer in get_context_data); there is no blanket default.
    page_type: GtmPageType | None = None
    use_build_etag: bool = True

    def get_etag(self, request, *args, **kwargs) -> str | None:
        if not self.use_build_etag:
            return None
        show_gtm = cookie_consent(request)["showGTM"]
        key = f"{settings.BUILD_TIMESTAMP}:{request.build_absolute_uri()}:{show_gtm}"
        return hashlib.sha256(key.encode()).hexdigest()

    def dispatch(self, request, *args, **kwargs):
        if not self.use_build_etag:
            return super().dispatch(request, *args, **kwargs)
        response = etag(self.get_etag)(super().dispatch)(request, *args, **kwargs)
        patch_vary_headers(response, ("Cookie",))
        return response

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["page_title"] = self.page_title
        context["page_allow_index"] = self.page_allow_index
        if self.page_type:
            context["gtm_data_layer"] = build_gtm_data_layer(page_type=self.page_type)
        if self.page_canonical_url_name:
            context["page_canonical_url"] = self.request.build_absolute_uri(reverse(self.page_canonical_url_name))
        return context
