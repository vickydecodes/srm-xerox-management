from pydantic import BaseModel, Field, field_validator


class InventoryProductCreate(BaseModel):
    inventory: str | None = None
    product: str = Field(min_length=1)
    variant: str | None = None
    quantity: float = Field(ge=0)
    price: float = Field(ge=0)

    @field_validator("inventory", "product", "variant")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class InventoryProductUpdate(BaseModel):
    inventory: str | None = None
    product: str | None = Field(default=None, min_length=1)
    variant: str | None = None
    quantity: float | None = Field(default=None, ge=0)
    price: float | None = Field(default=None, ge=0)

    @field_validator("inventory", "product", "variant")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class InventoryProductActiveStatus(BaseModel):
    active: bool
