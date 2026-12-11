from uuid import UUID

from pydantic import BaseModel

from innstack import Money
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetTarget,
    CatalogAssetUploadFile,
)
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)
from innstack.modules.catalog.domain.room.room_value_objects import RoomDetails, RoomSpecification


class UpdateHotelRequest(BaseModel):
    details: HotelDetails
    address: HotelAddress
    classification: HotelClassification


class CreateHotelRequest(UpdateHotelRequest): ...


class UpdateRoomRequest(BaseModel):
    details: RoomDetails
    specification: RoomSpecification
    price: Money


class CreateRoomRequest(UpdateRoomRequest):
    hotel_id: UUID


class ReserveCatalogAssetUploadRequest(BaseModel):
    target: CatalogAssetTarget
    file: CatalogAssetUploadFile
