from fastapi.security import HTTPBearer

BEARER_AUTH_SCHEME = HTTPBearer(scheme_name="JWT", auto_error=False)
