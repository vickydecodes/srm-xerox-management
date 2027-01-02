from typing import Literal
from pydantic import BaseModel, Field, model_validator


class BillItemInput(BaseModel):
    type: Literal["InventoryProduct", "Service"]
    item: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=0)
    price: float = Field(..., ge=0)
    size: str | None = None
    customSize: str | None = None


class CreateBillSchema(BaseModel):
    paymentMethod: Literal["CASH", "UPI", "CREDIT"]
    branch: str | None = None
    department: str | None = None
    shop: str | None = None
    order: str | None = None
    eventOrder: str | None = None
    xeroxOrder: str | None = None
    items: list[BillItemInput] = Field(..., min_length=1)
    discount: float = Field(default=0.0, ge=0)
    tax: float = Field(default=0.0, ge=0)
    status: Literal["UNPAID", "PAID", "CANCELLED"] | None = None
    remarks: str | None = None


class UpdateBillSchema(BaseModel):
    paymentMethod: Literal["CASH", "UPI", "CREDIT"] | None = None
    branch: str | None = None
    department: str | None = None
    shop: str | None = None
    order: str | None = None
    eventOrder: str | None = None
    xeroxOrder: str | None = None
    items: list[BillItemInput] | None = Field(default=None, min_length=1)
    discount: float | None = Field(default=None, ge=0)
    tax: float | None = Field(default=None, ge=0)
    status: Literal["UNPAID", "PAID", "CANCELLED"] | None = None
    remarks: str | None = None

    @model_validator(mode="after")
    def ensure_non_empty(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided to update")
        return self


class SetBillActiveStatusSchema(BaseModel):
    active: bool


class CreditBillActionSchema(BaseModel):
    remarks: str | None = None
