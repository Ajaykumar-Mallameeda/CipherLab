from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class Record(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Identity(Record):
    id: UUID
    email: str
    display_name: str
    role: Literal["student", "instructor", "administrator"]


class DomainMetadata(Record):
    id: UUID
    slug: str
    name: str
    description: str
    icon: str
    availability: Literal["available", "planned"]
    display_order: int
    capabilities: list[str]


class CategoryMetadata(Record):
    id: UUID
    slug: str
    name: str


class LessonMetadata(Record):
    id: UUID
    slug: str
    title: str


class ModuleMetadata(Record):
    id: UUID
    category_id: UUID
    slug: str
    name: str
    description: str
    availability: Literal["metadata", "planned"]
    scene_count: int


class ProgressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["started", "reviewed"]


class Progress(ProgressUpdate):
    lesson_id: UUID
    updated_at: datetime
    assessment_score: int | None = None
    model_config = ConfigDict(from_attributes=True)


class AssessmentAttempt(BaseModel):
    model_config = ConfigDict(extra="forbid")
    answers: list[Literal[0, 1, 2]] = Field(min_length=3, max_length=3)


class ErrorResponse(BaseModel):
    detail: str
    request_id: str


class HealthStatus(BaseModel):
    status: Literal["ok"]


class AuthOptions(BaseModel):
    development: bool
    google: bool
