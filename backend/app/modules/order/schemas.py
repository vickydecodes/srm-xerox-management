from datetime import datetime, timedelta, timezone
import json
from typing import Any, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


def _parse_json_if_needed(v: Any) -> Any:
    if isinstance(v, str):
        try:
            return json.loads(v)
        except Exception:
            return v
    return v


class ApprovalInput(BaseModel):
    status: Literal["pending", "approved", "rejected"]
    remarks: str | None = None


class ApproveActionSchema(BaseModel):
    status: Literal["approved", "rejected"]
    remarks: str | None = None
    verifyProofs: bool | None = None
    proofs: list[dict[str, Any]] | None = None


class ProofSchema(BaseModel):
    proof: str = Field(..., min_length=1)
    filename: str | None = None
    mimetype: str | None = None
    verified: bool = False


class VerifyProofSchema(BaseModel):
    proofIndex: int | None = Field(default=None, ge=0)
    proofUrl: str | None = None
    verified: bool


class SelfSupportSchema(BaseModel):
    name: str = Field(..., min_length=1)
    amount: float = Field(..., ge=0)


class OrderItemSchema(BaseModel):
    type: Literal["InventoryProduct", "Service"]
    item: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    quantity: float = Field(..., ge=0)
    price: float = Field(..., ge=0)
    total: float | None = Field(default=None, ge=0)
    size: str | None = None
    customSize: str | None = None
    customPriceAdded: bool = False
    customWidth: float | None = None
    customHeight: float | None = None
    customUnit: str | None = None
    customRate: float | None = None
    pages: float | None = Field(default=None, ge=0)
    copies: float | None = Field(default=None, ge=0)
    paperSize: str | None = None
    colorMode: str | None = None
    printSide: str | None = None
    binding: str | None = None
    attachment: Any = None


class CreateOrderSchema(BaseModel):
    orderType: Literal["WORK_ORDER", "XEROX_ORDER"] | None = None
    branch: str | None = None
    department: str | None = None
    shop: str | None = None
    purpose: str | None = None
    eventName: str | None = None
    eventDate: datetime | None = None
    eventStartDate: datetime | None = None
    eventEndDate: datetime | None = None
    approvedReferralNumber: str | None = None
    approvedDate: datetime | None = None
    attachmentEmail: EmailStr | None = None
    managementAmount: float | None = Field(default=None, ge=0)
    self_supports: list[SelfSupportSchema] = Field(default_factory=list)
    items: list[OrderItemSchema] = Field(default_factory=list)
    proofs: list[ProofSchema] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def map_event_date_alias(cls, data: Any) -> Any:
        if isinstance(data, dict):
            data = dict(data)
            if not data.get("eventDate") and data.get("eventStartDate"):
                data["eventDate"] = data["eventStartDate"]
            if not data.get("self_supports") and data.get("sponsors"):
                data["self_supports"] = data["sponsors"]
        return data

    @field_validator("eventDate", "eventStartDate", "eventEndDate", "approvedDate", "attachmentEmail", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: Any) -> Any:
        if v == "" or v is None:
            return None
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("eventDate")
    @classmethod
    def validate_event_date_72h(cls, v: datetime | None) -> datetime | None:
        if v is None:
            return None
        min_date_str = (datetime.now(timezone.utc) + timedelta(hours=72)).strftime("%Y-%m-%d")
        date_str = v.strftime("%Y-%m-%d")
        if date_str < min_date_str:
            raise ValueError("Event date must be at least 72 hours in advance")
        return v

    @field_validator("self_supports", "items", "proofs", "managementAmount", mode="before")
    @classmethod
    def parse_json_fields(cls, v: Any) -> Any:
        return _parse_json_if_needed(v)


class CreateEventOrderSchema(CreateOrderSchema):
    eventName: str = Field(..., min_length=1)
    eventDate: datetime
    approvedReferralNumber: str = Field(..., min_length=1)
    approvedDate: datetime


class UpdateOrderSchema(BaseModel):
    orderType: Literal["WORK_ORDER", "XEROX_ORDER"] | None = None
    shop: str | None = None
    purpose: str | None = None
    eventName: str | None = None
    eventDate: datetime | None = None
    eventStartDate: datetime | None = None
    eventEndDate: datetime | None = None
    approvedReferralNumber: str | None = None
    approvedDate: datetime | None = None
    attachmentEmail: EmailStr | None = None
    managementAmount: float | None = Field(default=None, ge=0)
    self_supports: list[SelfSupportSchema] | None = None
    items: list[OrderItemSchema] | None = None
    proofs: list[ProofSchema] | None = None

    @model_validator(mode="before")
    @classmethod
    def map_event_date_alias(cls, data: Any) -> Any:
        if isinstance(data, dict):
            data = dict(data)
            if not data.get("eventDate") and data.get("eventStartDate"):
                data["eventDate"] = data["eventStartDate"]
            if "self_supports" not in data and data.get("sponsors") is not None:
                data["self_supports"] = data["sponsors"]
        return data

    @field_validator("eventDate", "eventStartDate", "eventEndDate", "approvedDate", "attachmentEmail", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: Any) -> Any:
        if v == "" or v is None:
            return None
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @field_validator("self_supports", "items", "proofs", "managementAmount", mode="before")
    @classmethod
    def parse_json_fields(cls, v: Any) -> Any:
        return _parse_json_if_needed(v)
