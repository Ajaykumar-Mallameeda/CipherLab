import hashlib
import secrets
from datetime import timedelta
from typing import Annotated

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core import settings
from app.database import ExternalIdentity, LoginSession, User, get_db, utcnow
from app.schemas import AuthOptions, Identity

router = APIRouter(prefix="/auth", tags=["identity"])
DB = Annotated[Session, Depends(get_db)]
COOKIE = "cipherlab_session"
TTL = 8 * 3600
oauth = OAuth()
if settings.google_client_id:
    oauth.register(
        "google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile"},
    )


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def origin_check(request: Request):
    if request.headers.get("origin") != settings.public_origin:
        raise HTTPException(403, "Invalid request origin")


def current_user(request: Request, db: DB) -> User:
    token = request.cookies.get(COOKIE)
    session = db.get(LoginSession, token_hash(token)) if token else None
    if not session or session.expires_at <= utcnow():
        raise HTTPException(401, "Authentication required")
    return db.get(User, session.user_id)


CurrentUser = Annotated[User, Depends(current_user)]


def establish_session(db: Session, response: Response, user: User):
    token = secrets.token_urlsafe(32)
    db.add(
        LoginSession(
            token_hash=token_hash(token),
            user_id=user.id,
            expires_at=utcnow() + timedelta(seconds=TTL),
        )
    )
    db.commit()
    response.set_cookie(
        COOKIE,
        token,
        max_age=TTL,
        httponly=True,
        secure=settings.environment == "production",
        samesite="lax",
        path="/",
    )


@router.get("/options", response_model=AuthOptions)
def options():
    return {
        "development": settings.dev_auth and settings.environment != "production",
        "google": bool(settings.google_client_id),
    }


@router.post("/development", response_model=Identity, dependencies=[Depends(origin_check)])
def development_login(response: Response, db: DB):
    if not settings.dev_auth or settings.environment == "production":
        raise HTTPException(404, "Development login unavailable")
    email = "learner@cipherlab.invalid"
    db.execute(
        insert(User)
        .values(email=email, display_name="Development learner")
        .on_conflict_do_nothing(index_elements=[User.email])
    )
    user = db.scalar(select(User).where(User.email == email))
    establish_session(db, response, user)
    return user


@router.get("/google")
async def google_login(request: Request):
    if not settings.google_client_id:
        raise HTTPException(503, "Google login is not configured")
    return await oauth.google.authorize_redirect(
        request, settings.public_origin + "/api/v1/auth/google/callback"
    )


@router.get("/google/callback")
async def google_callback(request: Request, db: DB):
    if not settings.google_client_id:
        raise HTTPException(503, "Google login is not configured")
    try:
        token = await oauth.google.authorize_access_token(request)
        info = token["userinfo"]
        if not info.get("email_verified") or not info.get("sub"):
            raise ValueError("Unverified identity")
    except Exception as exc:
        raise HTTPException(401, "Google identity verification failed") from exc
    identity = db.get(ExternalIdentity, ("google", info["sub"]))
    if identity:
        user = db.get(User, identity.user_id)
    else:
        email = info["email"].lower()
        if db.scalar(select(User).where(User.email == email)):
            raise HTTPException(409, "Account linking requires support")
        user = User(email=email, display_name=info.get("name", email)[:200])
        db.add(user)
        db.flush()
        db.add(ExternalIdentity(provider="google", subject=info["sub"], user_id=user.id))
    response = RedirectResponse("/dashboard", status_code=303)
    establish_session(db, response, user)
    request.session.clear()
    return response


@router.get("/me", response_model=Identity)
def me(user: CurrentUser):
    return user


@router.post("/logout", status_code=204, dependencies=[Depends(origin_check)])
def logout(request: Request, db: DB):
    token = request.cookies.get(COOKIE)
    session = db.get(LoginSession, token_hash(token)) if token else None
    if session:
        db.delete(session)
        db.commit()
    response = Response(status_code=204)
    response.delete_cookie(COOKIE, path="/")
    return response
