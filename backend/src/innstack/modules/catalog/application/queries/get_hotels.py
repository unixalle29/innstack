from dataclasses import dataclass, field

from innstack import AccountRole, BusinessError, FailureKind, PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.hotel_summary import Hotels
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader


@dataclass(slots=True, frozen=True)
class GetHotelsQuery(UseCase[Hotels]):
    pagination: PageRequest = field(default_factory=PageRequest)


class GetHotelsHandler(UseCaseHandler[GetHotelsQuery, Hotels]):
    def __init__(self, identity_provider: PrincipalProvider, hotel_reader: HotelReader) -> None:
        self._identity_provider = identity_provider
        self._hotel_reader = hotel_reader

    async def execute(self, request: GetHotelsQuery) -> Hotels:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)
        return await self._hotel_reader.list_all(pagination=request.pagination)
