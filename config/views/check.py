from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.cache import never_cache

from judgments.utils.utils import get_document_by_uri_from_cache


@never_cache
def status(request):
    document_cache_info = get_document_by_uri_from_cache.cache_info()

    return JsonResponse(
        {
            "status": "OK",
            "build_timestamp": settings.BUILD_TIMESTAMP,
            "document_cache": {
                "hits": document_cache_info.hits,
                "misses": document_cache_info.misses,
                "current_size": document_cache_info.currsize,
                "max_size": document_cache_info.maxsize,
            },
        }
    )
