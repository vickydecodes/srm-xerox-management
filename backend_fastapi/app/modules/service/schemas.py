from typing import Any
from pydantic import BaseModel, Field, field_validator


class ServiceMaterial(BaseModel):
    product: str = Field(min_length=1)
    quantity: float = Field(ge=0)


class ServiceCreate(BaseModel):
    name: str = Field(min_length=2)
    description: str | None = None
    unit: str = Field(min_length=1)
    price: float = Field(default=0, ge=0)
    code: str | None = None
    isWorkOrder: bool = False
    isCustomSize: bool = False
    hasMultipleSizes: bool = False
    sizes: list[Any] = Field(default_factory=list)
    materials: list[ServiceMaterial] = Field(default_factory=list)

    @field_validator("name", "description", "unit", "code")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    description: str | None = None
    unit: str | None = Field(default=None, min_length=1)
    price: float | None = Field(default=None, ge=0)
    isWorkOrder: bool | None = None
    isCustomSize: bool | None = None
    sizes: list[Any] | None = None
    materials: list[ServiceMaterial] | None = None

    @field_validator("name", "description", "unit")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ServiceActiveStatus(BaseModel):
    active: bool
