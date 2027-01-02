from typing import Literal
from pydantic import BaseModel, Field, field_validator


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2)
    code: str = Field(min_length=1)
    branch: str | None = None

    @field_validator("name", "code", "branch")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    code: str | None = Field(default=None, min_length=1)
    branch: str | None = None

    @field_validator("name", "code", "branch")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class DepartmentActiveStatus(BaseModel):
    active: bool


class ClearCreditRequest(BaseModel):
    billIds: list[str] | None = None
    amount: float = Field(gt=0)
    paymentMethod: Literal["CASH", "UPI", "OTHER"]
    otherPaymentMethod: str | None = None
    remarks: str | None = None
