from pydantic import BaseModel, Field, field_validator


class ShopCreate(BaseModel):
    name: str = Field(min_length=2)
    phone: str = Field(min_length=1)
    email: str | None = None
    code: str | None = None

    @field_validator("name", "phone", "email", "code")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ShopUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    phone: str | None = Field(default=None, min_length=1)
    email: str | None = None

    @field_validator("name", "phone", "email")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class ShopActiveStatus(BaseModel):
    active: bool
