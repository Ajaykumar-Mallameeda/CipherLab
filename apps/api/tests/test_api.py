import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core import Settings
from app.main import app

client = TestClient(app)


def test_liveness():
    response = client.get("/api/v1/health/live")
    assert response.json() == {"status": "ok"}
    assert response.headers["x-request-id"]


def test_unauthenticated():
    assert client.get("/api/v1/domains").status_code == 401


def test_csrf():
    assert client.post("/api/v1/auth/development").status_code == 403


def test_production_excludes_development():
    with pytest.raises(ValidationError):
        Settings(environment="production", dev_auth=True)
