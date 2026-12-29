"""Persist server-validated RSA knowledge checks."""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("lesson_progress", sa.Column("assessment_score", sa.Integer(), nullable=True))
    op.create_check_constraint(
        "ck_lesson_progress_assessment_score", "lesson_progress", "assessment_score between 0 and 3"
    )


def downgrade():
    op.drop_constraint("ck_lesson_progress_assessment_score", "lesson_progress", type_="check")
    op.drop_column("lesson_progress", "assessment_score")
