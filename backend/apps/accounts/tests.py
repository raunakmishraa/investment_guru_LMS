from rest_framework.test import APITestCase
from rest_framework import status
from .models import User

class AccountFoundationTests(APITestCase):
    def test_registration_creates_unverified_learner(self):
        response = self.client.post("/api/v1/auth/register/", {
            "email": "learner@example.com",
            "first_name": "Test",
            "last_name": "Learner",
            "phone": "+9779800000000",
            "password": "A-strong-test-password-2026",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email="learner@example.com")
        self.assertFalse(user.is_email_verified)
        self.assertEqual(user.role, User.Role.LEARNER)

    def test_unverified_user_cannot_log_in(self):
        User.objects.create_user(
            email="pending@example.com",
            password="A-strong-test-password-2026",
            first_name="Pending",
            is_email_verified=False,
        )
        response = self.client.post("/api/v1/auth/login/", {
            "email": "pending@example.com",
            "password": "A-strong-test-password-2026",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_health_endpoint(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()["status"], "ok")
