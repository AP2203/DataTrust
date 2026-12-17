from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from app.core.database import Base


class DriftHistory(Base):
    __tablename__ = "drift_history"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    reference_filename = Column(String(255), nullable=False)
    current_filename = Column(String(255), nullable=False)

    compared_columns = Column(Integer, nullable=True)

    drift_report = Column(JSON, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
