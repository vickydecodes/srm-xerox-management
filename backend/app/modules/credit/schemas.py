from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, model_validator


class CreateCreditPaymentSchema(BaseModel):
    department: str = Field(..., min_length=1)
    bills: list[str] = Field(..., min_length=1)
    amount: float = Field(..., ge=0)
    paymentMethod: Literal["CASH", "UPI"]
    otherPaymentMethod: str | None = None
    remarks: str | None = None


class UpdateCreditPaymentSchema(BaseModel):
    department: str | None = None
    bills: list[str] | None = Field(default=None, min_length=1)
    amount: float | None = Field(default=None, ge=0)
    paymentMethod: Literal["CASH", "UPI"] | None = None
    otherPaymentMethod: str | None = None
    date: datetime | None = None
    remarks: str | None = None

    @model_validator(mode="after")
    def ensure_non_empty(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided to update")
        return self
