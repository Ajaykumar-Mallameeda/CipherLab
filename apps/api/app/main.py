import logging
import time
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.sessions import SessionMiddleware

from app.auth import DB, CurrentUser, origin_check
from app.auth import router as auth_router
from app.core import settings
from app.database import Category, Domain, Lesson, LessonProgress, Module, utcnow
from app.schemas import (
    AssessmentAttempt,
    CategoryMetadata,
    DomainMetadata,
    ErrorResponse,
    HealthStatus,
    LessonMetadata,
    ModuleMetadata,
    Progress,
    ProgressUpdate,
)

logging.basicConfig(level=logging.INFO, format="%(message)s")
logger = logging.getLogger("cipherlab")
app = FastAPI(title="CipherLab API", version="1.0.0")
if settings.google_client_id:
    app.add_middleware(
        SessionMiddleware,
        secret_key=settings.session_secret,
        https_only=settings.environment == "production",
        same_site="lax",
        max_age=600,
    )


@app.middleware("http")
async def request_context(request: Request, call_next):
    request.state.request_id = str(uuid4())
    started = time.monotonic()
    try:
        length = int(request.headers.get("content-length", "0"))
        if length > 65536:
            response = JSONResponse(
                {"detail": "Request too large", "request_id": request.state.request_id}, 413
            )
        elif request.method in {"POST", "PUT", "PATCH"} and "transfer-encoding" in request.headers:
            response = JSONResponse(
                {"detail": "Chunked requests unavailable", "request_id": request.state.request_id},
                411,
            )
        else:
            response = await call_next(request)
    except Exception as error:  # noqa: BLE001 - boundary redacts error details
        logger.error("request failed id=%s type=%s", request.state.request_id, type(error).__name__)
        response = JSONResponse(
            {"detail": "Internal server error", "request_id": request.state.request_id}, 500
        )
    response.headers["X-Request-ID"] = request.state.request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "no-store"
    logger.info(
        '{"request_id":"%s","method":"%s","status":%d,"duration_ms":%.1f}',
        request.state.request_id,
        request.method,
        response.status_code,
        (time.monotonic() - started) * 1000,
    )
    return response


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    return JSONResponse(
        {"detail": exc.detail, "request_id": request.state.request_id},
        exc.status_code,
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    return JSONResponse(
        {"detail": "Invalid request fields", "request_id": request.state.request_id}, 422
    )


@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc: SQLAlchemyError):
    logger.error("Database error id=%s type=%s", request.state.request_id, type(exc).__name__)
    return JSONResponse(
        {"detail": "Database unavailable", "request_id": request.state.request_id}, 503
    )


api = APIRouter(
    prefix="/api/v1",
    responses={code: {"model": ErrorResponse} for code in (401, 403, 404, 422, 500, 503)},
)
api.include_router(auth_router)


@api.get("/health/live", response_model=HealthStatus)
def live():
    return {"status": "ok"}


@api.get("/health/ready", response_model=HealthStatus)
def ready(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


@api.get("/domains", response_model=list[DomainMetadata])
def domains(db: DB, user: CurrentUser):
    return db.scalars(select(Domain).order_by(Domain.display_order)).all()


@api.get("/domains/{slug}", response_model=DomainMetadata)
def domain(slug: str, db: DB, user: CurrentUser):
    result = db.scalar(select(Domain).where(Domain.slug == slug))
    if result is None:
        raise HTTPException(404, "Domain not found")
    return result


@api.get("/domains/{slug}/categories", response_model=list[CategoryMetadata])
def categories(slug: str, db: DB, user: CurrentUser):
    return db.scalars(
        select(Category).join(Domain).where(Domain.slug == slug).order_by(Category.name)
    ).all()


@api.get("/modules", response_model=list[ModuleMetadata])
def modules(db: DB, user: CurrentUser, domain: str | None = None):
    query = select(Module).join(Category).join(Domain)
    if domain:
        query = query.where(Domain.slug == domain)
    return db.scalars(query.order_by(Module.name)).all()


@api.get("/modules/{slug}", response_model=ModuleMetadata)
def module(slug: str, db: DB, user: CurrentUser, domain: str | None = None):
    query = select(Module).join(Category).join(Domain).where(Module.slug == slug)
    if domain:
        query = query.where(Domain.slug == domain)
    result = db.scalar(query)
    if result is None:
        raise HTTPException(404, "Module not found")
    return result


@api.get("/modules/{slug}/lessons", response_model=list[LessonMetadata])
def lessons(slug: str, db: DB, user: CurrentUser):
    return db.scalars(
        select(Lesson).join(Module).where(Module.slug == slug).order_by(Lesson.slug)
    ).all()


@api.get("/progress", response_model=list[Progress])
def progress(db: DB, user: CurrentUser, domain: str | None = None):
    query = select(LessonProgress).where(LessonProgress.user_id == user.id)
    if domain:
        query = (
            query.join(Lesson, LessonProgress.lesson_id == Lesson.id)
            .join(Module, Lesson.module_id == Module.id)
            .join(Category, Module.category_id == Category.id)
            .join(Domain, Category.domain_id == Domain.id)
            .where(Domain.slug == domain)
        )
    return db.scalars(query).all()


@api.put("/progress/{lesson_id}", response_model=Progress, dependencies=[Depends(origin_check)])
def update_progress(lesson_id: UUID, update: ProgressUpdate, db: DB, user: CurrentUser):
    if not db.get(Lesson, lesson_id):
        raise HTTPException(404, "Lesson not found")
    data = {
        "user_id": user.id,
        "lesson_id": lesson_id,
        "status": update.status,
        "updated_at": utcnow(),
    }
    statement = (
        insert(LessonProgress)
        .values(**data)
        .on_conflict_do_update(
            index_elements=[LessonProgress.user_id, LessonProgress.lesson_id],
            set_={
                "status": update.status,
                "updated_at": data["updated_at"],
                **({"assessment_score": None} if update.status == "started" else {}),
            },
        )
    )
    db.execute(statement)
    db.commit()
    return db.get(LessonProgress, (user.id, lesson_id))


@api.post(
    "/progress/{lesson_id}/assessment",
    response_model=Progress,
    dependencies=[Depends(origin_check)],
)
def assess(lesson_id: UUID, attempt: AssessmentAttempt, db: DB, user: CurrentUser):
    lesson = db.scalar(
        select(Lesson)
        .join(Module)
        .where(Lesson.id == lesson_id, Lesson.slug == "assessment", Module.slug == "rsa")
    )
    if lesson is None:
        raise HTTPException(404, "Assessment not found")
    score = sum(
        answer == expected for answer, expected in zip(attempt.answers, (0, 2, 1), strict=True)
    )
    data = {
        "user_id": user.id,
        "lesson_id": lesson_id,
        "status": "reviewed",
        "updated_at": utcnow(),
        "assessment_score": score,
    }
    db.execute(
        insert(LessonProgress)
        .values(**data)
        .on_conflict_do_update(
            index_elements=[LessonProgress.user_id, LessonProgress.lesson_id],
            set_={
                "status": "reviewed",
                "updated_at": data["updated_at"],
                "assessment_score": score,
            },
        )
    )
    db.commit()
    return db.get(LessonProgress, (user.id, lesson_id))


app.include_router(api)
