import hashlib
import re
import secrets
from datetime import timedelta
from typing import Annotated
from urllib.parse import urlencode

from authlib.common.errors import AuthlibBaseError
from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from httpx import HTTPError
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
DEV_EMAIL = "learner@cipherlab.invalid"
PROTECTED_PATH = re.compile(r"/(?:dashboard|settings(?:/components)?|workspace(?:/[a-z0-9-]+)+)/?")
oauth = OAuth()
if settings.google_client_id:
    oauth.register(
        "google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile"},
    )


def safe_destination(value: str | None) -> str:
    if not isinstance(value, str) or len(value) > 1024:
        return "/dashboard"
    if any(ord(char) < 32 or char == "\\" for char in value):
        return "/dashboard"
    if not PROTECTED_PATH.fullmatch(re.split(r"[?#]", value, maxsplit=1)[0]):
        return "/dashboard"
    return value


def google_retry(destination: str) -> RedirectResponse:
    query = urlencode({"next": destination, "reason": "google"})
    return RedirectResponse("/login?" + query, status_code=303)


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
    user = db.get(User, session.user_id)
    if not user or (settings.environment == "production" and user.email == DEV_EMAIL):
        raise HTTPException(401, "Authentication required")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def establish_session(db: Session, response: Response, user: User, request: Request):
    previous = request.cookies.get(COOKIE)
    if previous and (session := db.get(LoginSession, token_hash(previous))):
        db.delete(session)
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
        "development": settings.dev_auth and settings.environment in {"development", "test"},
        "google": bool(settings.google_client_id),
    }


@router.post("/development", response_model=Identity, dependencies=[Depends(origin_check)])
def development_login(request: Request, response: Response, db: DB):
    if not settings.dev_auth or settings.environment not in {"development", "test"}:
        raise HTTPException(404, "Development login unavailable")
    email = DEV_EMAIL
    db.execute(
        insert(User)
        .values(email=email, display_name="Development learner")
        .on_conflict_do_nothing(index_elements=[User.email])
    )
    user = db.scalar(select(User).where(User.email == email))
    establish_session(db, response, user, request)
    return user


@router.get("/google")
async def google_login(request: Request, next: str | None = None):
    destination = safe_destination(next)
    if not settings.google_client_id:
        return google_retry(destination)
    try:
        response = await oauth.google.authorize_redirect(
            request, settings.public_origin + "/api/v1/auth/google/callback"
        )
        request.session["return_to"] = destination
        return response
    except (AuthlibBaseError, HTTPError, KeyError, ValueError, TypeError):
        request.session.clear()
        return google_retry(destination)


@router.get("/google/callback")
async def google_callback(request: Request, db: DB):
    if not settings.google_client_id:
        return google_retry("/dashboard")
    destination = safe_destination(request.session.get("return_to"))
    try:
        token = await oauth.google.authorize_access_token(request)
        info = token["userinfo"]
        if info.get("email_verified") is not True or not info.get("sub") or not info.get("email"):
            raise ValueError("Unverified identity")
    except (AuthlibBaseError, HTTPError, KeyError, ValueError, TypeError):
        request.session.clear()
        return google_retry(destination)
    identity = db.get(ExternalIdentity, ("google", info["sub"]))
    if identity:
        user = db.get(User, identity.user_id)
    else:
        email = info["email"].lower()
        if db.scalar(select(User).where(User.email == email)):
            request.session.clear()
            return google_retry(destination)
        user = User(email=email, display_name=info.get("name", email)[:200])
        db.add(user)
        db.flush()
        db.add(ExternalIdentity(provider="google", subject=info["sub"], user_id=user.id))
    response = RedirectResponse(destination, status_code=303)
    establish_session(db, response, user, request)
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
