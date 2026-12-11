from dataclasses import dataclass, field

from innstack import PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.reviews.application.models.review_summary import ReviewFilters, Reviews
from innstack.modules.reviews.application.protocols.review_reader import ReviewReader


@dataclass(slots=True, frozen=True)
class GetReviewsQuery(UseCase[Reviews]):
    filters: ReviewFilters = field(default_factory=ReviewFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetReviewsHandler(UseCaseHandler[GetReviewsQuery, Reviews]):
    def __init__(self, identity_provider: PrincipalProvider, review_reader: ReviewReader) -> None:
        self._identity_provider = identity_provider
        self._review_reader = review_reader

    async def execute(self, request: GetReviewsQuery) -> Reviews:
        self._identity_provider.get_principal()
        return await self._review_reader.list_all(filters=request.filters, pagination=request.pagination)
