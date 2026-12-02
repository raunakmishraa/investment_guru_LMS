from rest_framework import generics, permissions
from rest_framework.response import Response

class CourseListView(generics.GenericAPIView):
    """Temporary catalogue endpoint; course models are introduced in the course phase."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"results": [], "detail": "Course catalogue foundation is ready; no courses have been published yet."})
