from uuid import uuid4

from fastapi import Request
from fastapi.responses import JSONResponse


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, headers: dict[str, str] | None = None):
        self.status = status
        self.code = code
        self.message = message
        self.headers = headers or {}


def not_found() -> ApiError:
    return ApiError(404, "NOT_FOUND", "请求的内容不存在")


def invalid_cursor() -> ApiError:
    return ApiError(422, "INVALID_CURSOR", "列表位置已失效，请重新加载")


def error_response(request: Request, error: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=error.status,
        content={
            "error": {
                "code": error.code,
                "message": error.message,
                "request_id": getattr(request.state, "request_id", str(uuid4())),
            }
        },
        headers=error.headers,
    )
