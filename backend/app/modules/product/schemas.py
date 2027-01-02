import json
from typing import Any
from pydantic import BaseModel, Field, field_validator


class ProductCreate(BaseModel):
    name: str = Field(min_length=2)
    description: str | None = None
    code: str | None = None
    attributes: dict[str, Any] = Field(default_factory=dict)
    variants: list[dict[str, Any]] = Field(default_factory=list)

    @field_validator("variants", mode="before")
    @classmethod
    def normalize_variants(cls, v: Any) -> list[dict[str, Any]]:
        if v is None or v == "":
            return []
        if isinstance(v, dict):
            return [v] if v else []
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, dict):
                    return [parsed] if parsed else []
                return parsed if isinstance(parsed, list) else []
            except Exception:
                return []
        return v

    @field_validator("name", "description", "code")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    description: str | None = None
    attributes: dict[str, Any] | None = None
    variants: list[dict[str, Any]] | None = None

    @field_validator("variants", mode="before")
    @classmethod
    def normalize_variants(cls, v: Any) -> list[dict[str, Any]] | None:
        if v is None:
            return None
        if v == "":
            return []
        if isinstance(v, dict):
            return [v] if v else []
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, dict):
                    return [parsed] if parsed else []
                return parsed if isinstance(parsed, list) else []
            except Exception:
                return []
        return v

    @field_validator("name", "description")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ProductActiveStatus(BaseModel):
    active: bool
