from datetime import datetime, timedelta, timezone
import json
from typing import Any, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator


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
    size: str | None = None
    customSize: str | None = None
    customPriceAdded: bool = False
    customWidth: float | None = None
    customHeight: float | None = None
    customUnit: str | None = None
    customRate: float | None = None
    attachment: Any = None


class CreateOrderSchema(BaseModel):
    orderType: Literal["WORK_ORDER", "XEROX_ORDER"] | None = None
    branch: str | None = None
    department: str | None = None
    shop: str | None = None
    purpose: str | None = None
    eventName: str | None = None
    eventDate: datetime | None = None
    approvedReferralNumber: str | None = None
    approvedDate: datetime | None = None
    attachmentEmail: EmailStr | None = None
    managementAmount: float | None = Field(default=None, ge=0)
    self_supports: list[SelfSupportSchema] = Field(default_factory=list)
    items: list[OrderItemSchema] = Field(default_factory=list)
    proofs: list[ProofSchema] = Field(default_factory=list)
    branchAdminApproval: ApprovalInput | None = None
    superAdminApproval: ApprovalInput | None = None
    status: Literal[
        "draft", "pending", "in_progress", "ready_for_pickup", "delivered", "rejected"
    ] | None = None

    @field_validator("eventDate", "approvedDate", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: Any) -> Any:
        if v == "" or v is None:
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


class UpdateOrderSchema(BaseModel):
    orderType: Literal["WORK_ORDER", "XEROX_ORDER"] | None = None
    shop: str | None = None
    purpose: str | None = None
    eventName: str | None = None
    eventDate: datetime | None = None
    approvedReferralNumber: str | None = None
    approvedDate: datetime | None = None
    attachmentEmail: EmailStr | None = None
    managementAmount: float | None = Field(default=None, ge=0)
    self_supports: list[SelfSupportSchema] | None = None
    items: list[OrderItemSchema] | None = None
    proofs: list[ProofSchema] | None = None
    branchAdminApproval: ApprovalInput | None = None
    superAdminApproval: ApprovalInput | None = None
    status: Literal[
        "draft", "pending", "in_progress", "ready_for_pickup", "delivered", "rejected"
    ] | None = None

    @field_validator("eventDate", "approvedDate", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: Any) -> Any:
        if v == "" or v is None:
            return None
        return v

    @field_validator("self_supports", "items", "proofs", "managementAmount", mode="before")
    @classmethod
    def parse_json_fields(cls, v: Any) -> Any:
        return _parse_json_if_needed(v)
