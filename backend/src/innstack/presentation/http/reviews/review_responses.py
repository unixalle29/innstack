from datetime import datetime
from uuid import UUID

from pydantic import AliasPath, BaseModel, ConfigDict, Field

from innstack.modules.reviews.domain.review.review_value_objects import ReviewTargetType


class ReviewTargetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    type: ReviewTargetType = Field(validation_alias="target_type", description="Review target type.")
    id: UUID = Field(validation_alias="target_id", description="Review target identifier.")


class ReviewAuthorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str = Field(description="Review author name.")


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(description="Review identifier.")
    target: ReviewTargetResponse = Field(validation_alias="subject", description="Reviewed hotel or room.")
    author: ReviewAuthorResponse = Field(description="Review author.")
    rating: int = Field(validation_alias=AliasPath("content", "rating"), description="Review rating.")
    text: str = Field(validation_alias=AliasPath("content", "text"), description="Review text.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")


class ReviewListResponse(BaseModel):
    items: list[ReviewResponse] = Field(description="Reviews page.")
    total: int = Field(description="Total number of reviews.")
    average_rating: float = Field(serialization_alias="averageRating", description="Average review rating.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")
