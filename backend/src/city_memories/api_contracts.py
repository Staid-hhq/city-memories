"""Shared response models, pagination parameters and signed cursors for the HTTP API."""

import base64
import hashlib
import hmac
import json
from typing import Annotated

from fastapi import Query, Request
from pydantic import BaseModel

from city_memories.errors import invalid_cursor

Limit = Annotated[int, Query(ge=1, le=100)]
Cursor = Annotated[str | None, Query(max_length=1024)]


class Envelope[T](BaseModel):
    data: T


class PageData[T](BaseModel):
    items: list[T]
    next_cursor: str | None


def encode_cursor(request: Request, scope: str, keys: list) -> str:
    payload = base64.urlsafe_b64encode(json.dumps([scope, keys], ensure_ascii=False).encode())
    signature = hmac.new(request.app.state.auth.secret, payload, hashlib.sha256).hexdigest()
    return payload.decode() + "." + signature


def decode_cursor(request: Request, cursor: str | None, scope: str) -> list | None:
    if cursor is None:
        return None
    try:
        payload, signature = cursor.rsplit(".", 1)
        expected = hmac.new(
            request.app.state.auth.secret, payload.encode(), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(signature.encode(), expected.encode()):
            raise ValueError
        saved_scope, keys = json.loads(base64.urlsafe_b64decode(payload))
        if saved_scope != scope or not isinstance(keys, list) or len(keys) != 2:
            raise ValueError
        return keys
    except (ValueError, TypeError, UnicodeError) as exc:
        raise invalid_cursor() from exc
