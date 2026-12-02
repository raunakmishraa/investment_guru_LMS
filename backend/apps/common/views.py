from django.http import JsonResponse
from django.db import connection
from django.db.utils import OperationalError

def health_check(request):
    """Minimal readiness endpoint; does not disclose environment or secrets."""
    try:
        connection.ensure_connection()
    except OperationalError:
        return JsonResponse({"status": "unavailable", "database": "unavailable"}, status=503)
    return JsonResponse({"status": "ok", "database": "ok"})
