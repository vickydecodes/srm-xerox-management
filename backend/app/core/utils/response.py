from math import ceil
from typing import Any
from fastapi.responses import JSONResponse


def send_success(message: str, data: Any = None, status_code: int = 200) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "success": True,
            "message": message,
            "data": data,
        },
    )


def send_created(entity: str, data: Any) -> JSONResponse:
    return send_success(f"{entity} created successfully", data, status_code=201)


def send_paginated(
    entity: str,
    data: list[Any],
    total: int,
    page: int = 1,
    limit: int = 10,
) -> JSONResponse:
    pages = max(1, ceil(total / limit)) if limit > 0 else 1
    return JSONResponse(
        status_code=200,
        content={
            "success": True,
            "message": f"{entity} list retrieved successfully",
            "data": data,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": pages,
                "hasNext": page < pages,
                "hasPrev": page > 1,
            },
        },
    )
