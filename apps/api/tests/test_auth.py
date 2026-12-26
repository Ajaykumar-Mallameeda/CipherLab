import os

from fastapi.testclient import TestClient

from app.auth import safe_destination
from app.core import settings
from app.main import app


def test_configured_destination_is_internal():
    destination = "/workspace/cryptography/learn/rsa/totient?scene=totient"
    assert safe_destination(destination) == destination
    assert safe_destination("/settings/components") == "/settings/components"
    assert safe_destination("https://example.invalid/") == "/dashboard"
    assert safe_destination("/login") == "/dashboard"


def test_google_unavailable_recovery():
    if settings.google_client_id:
        return
    with TestClient(app, follow_redirects=False) as client:
        response = client.get("/api/v1/auth/google/callback")
        assert response.status_code == 303
        assert "reason=google" in response.headers["location"]


def test_production_dev_route_is_disabled():
    if os.getenv("ENVIRONMENT") != "production":
        return
    with TestClient(app, base_url=settings.public_origin) as client:
        assert client.get("/api/v1/auth/options").json()["development"] is False
        response = client.post("/api/v1/auth/development", headers={"origin": settings.public_origin})
        assert response.status_code == 404
        assert "cipherlab_session" not in response.cookies
