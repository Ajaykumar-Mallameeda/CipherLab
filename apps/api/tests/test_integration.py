import os
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import COOKIE, token_hash
from app.core import settings
from app.database import LessonProgress, LoginSession, User, engine, utcnow
from app.main import app

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_DB_TESTS") != "1", reason="Requires migrated PostgreSQL development database"
)


def test_persisted_progress():
    with TestClient(app) as client:
        headers = {"origin": settings.public_origin}
        assert client.get("/api/v1/health/ready").status_code == 200
        assert client.post("/api/v1/auth/development", headers=headers).status_code == 200
        assert any(d["slug"] == "cryptography" for d in client.get("/api/v1/domains").json())
        assert client.get("/api/v1/modules/rsa").json()["scene_count"] == 16
        lesson = client.get("/api/v1/modules/rsa/lessons").json()[0]
        assert (
            client.put(
                "/api/v1/progress/" + lesson["id"], json={"status": "reviewed"}, headers=headers
            ).status_code
            == 200
        )
        assert any(
            p["lesson_id"] == lesson["id"] and p["status"] == "reviewed"
            for p in client.get("/api/v1/progress").json()
        )
        assert (
            client.put(
                "/api/v1/progress/" + lesson["id"], json={"status": "completed"}, headers=headers
            ).status_code
            == 422
        )
        assert client.post("/api/v1/auth/logout", headers=headers).status_code == 204
        assert client.get("/api/v1/progress").status_code == 401


def test_ownership_and_constraint():
    headers = {"origin": settings.public_origin}
    with TestClient(app) as learner, TestClient(app) as other, Session(engine) as db:
        learner.post("/api/v1/auth/development", headers=headers).raise_for_status()
        lesson_id = learner.get("/api/v1/modules/rsa/lessons").json()[0]["id"]
        learner.put(
            f"/api/v1/progress/{lesson_id}", json={"status": "reviewed"}, headers=headers
        ).raise_for_status()
        user_id = uuid4()
        token = uuid4().hex
        db.add(
            User(id=user_id, email=f"{user_id}@cipherlab.invalid", display_name="Ownership test")
        )
        db.flush()
        db.add(
            LoginSession(
                user_id=user_id,
                token_hash=token_hash(token),
                expires_at=utcnow() + timedelta(minutes=1),
            )
        )
        db.commit()
        try:
            other.cookies.set(COOKIE, token)
            assert other.get("/api/v1/progress").json() == []
            assert (
                other.put(
                    f"/api/v1/progress/{lesson_id}",
                    json={
                        "status": "started",
                        "user_id": learner.get("/api/v1/auth/me").json()["id"],
                    },
                    headers=headers,
                ).status_code
                == 422
            )
            other.put(
                f"/api/v1/progress/{lesson_id}", json={"status": "started"}, headers=headers
            ).raise_for_status()
            assert learner.get("/api/v1/progress").json()[0]["status"] == "reviewed"
            row = db.query(LessonProgress).filter_by(user_id=user_id).one()
            row.status = "forged"
            with pytest.raises(IntegrityError):
                db.commit()
            db.rollback()
        finally:
            db.delete(db.get(User, user_id))
            db.commit()


def test_assessment_persists_server_score():
    headers = {"origin": settings.public_origin}
    with TestClient(app) as client, Session(engine) as db:
        user_id = uuid4()
        token = uuid4().hex
        db.add(
            User(id=user_id, email=f"{user_id}@cipherlab.invalid", display_name="Assessment test")
        )
        db.flush()
        db.add(
            LoginSession(
                user_id=user_id,
                token_hash=token_hash(token),
                expires_at=utcnow() + timedelta(minutes=1),
            )
        )
        db.commit()
        try:
            client.cookies.set(COOKIE, token)
            lessons = client.get("/api/v1/modules/rsa/lessons").json()
            assessment = next(lesson for lesson in lessons if lesson["slug"] == "assessment")
            url = f"/api/v1/progress/{assessment['id']}"
            assert (
                client.post(
                    url + "/assessment", json={"answers": [0, 0, 0], "score": 3}, headers=headers
                ).status_code
                == 422
            )
            response = client.post(
                url + "/assessment", json={"answers": [0, 0, 1]}, headers=headers
            )
            assert response.json()["assessment_score"] == 2
            response = client.post(
                url + "/assessment", json={"answers": [0, 2, 1]}, headers=headers
            )
            assert response.json()["assessment_score"] == 3
            assert client.get("/api/v1/progress").json()[0]["assessment_score"] == 3
            assert (
                client.put(url, json={"status": "reviewed"}, headers=headers).json()[
                    "assessment_score"
                ]
                == 3
            )
            assert (
                client.put(url, json={"status": "started"}, headers=headers).json()[
                    "assessment_score"
                ]
                is None
            )
        finally:
            db.delete(db.get(User, user_id))
            db.commit()


def test_expired_session_and_rotation():
    headers = {"origin": settings.public_origin}
    with TestClient(app) as client, TestClient(app) as old, Session(engine) as db:
        first = client.post("/api/v1/auth/development", headers=headers)
        first.raise_for_status()
        first_cookie = first.cookies[COOKIE]
        second = client.post("/api/v1/auth/development", headers=headers)
        second.raise_for_status()
        second_cookie = second.cookies[COOKIE]
        assert second_cookie != first_cookie
        old.cookies.set(COOKIE, first_cookie)
        assert old.get("/api/v1/auth/me").status_code == 401
        row = db.get(LoginSession, token_hash(second_cookie))
        row.expires_at = utcnow() - timedelta(seconds=1)
        db.commit()
        assert client.get("/api/v1/auth/me").status_code == 401
