from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class FavoriteResponse(BaseModel):
    id: UUID = Field(description="Favorite identifier.")
    room_id: UUID = Field(serialization_alias="roomId", description="Saved room identifier.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")


class FavoriteListResponse(BaseModel):
    items: list[FavoriteResponse] = Field(description="Favorites page.")
    total: int = Field(description="Total number of favorites.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")
