from uuid import UUID

from pydantic import BaseModel, Field

from innstack.modules.reviews.domain.review.review_value_objects import ReviewTargetType


class CreateReviewRequest(BaseModel):
    target_type: ReviewTargetType = Field(description="Review target type.")
    target_id: UUID = Field(description="Hotel or room identifier.")
    rating: int = Field(ge=1, le=10, description="Review rating from 1 to 10.")
    text: str = Field(min_length=1, max_length=2000, description="Review text.")
