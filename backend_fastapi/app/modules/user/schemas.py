from typing import Literal
from pydantic import BaseModel, Field, field_validator, model_validator

RoleLiteral = Literal[
    "super_admin",
    "branch_admin",
    "manager",
    "department_admin",
    "shop_admin",
    "staff",
]


class UserCreate(BaseModel):
    name: str = Field(min_length=2)
    email: str = Field(min_length=3)
    phone: str = Field(min_length=10)
    address: str | None = None
    login_id: str | None = None
    password: str | None = Field(default=None, min_length=6)
    role: RoleLiteral
    branch: str | None = None
    department: str | None = None
    shop: str | None = None

    @field_validator("name", "email", "phone", "address", "login_id", "branch", "department", "shop")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None

    @model_validator(mode="after")
    def validate_role_requirements(self):
        if self.role == "shop_admin" and not self.shop:
            raise ValueError("Shop is required for shop_admin role")
        if self.role == "department_admin" and (not self.department or not self.branch):
            raise ValueError("Branch and department are required for department_admin role")
        if self.role in ("branch_admin", "manager") and not self.branch:
            raise ValueError("Branch is required for branch_admin/manager role")
        return self


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    email: str | None = Field(default=None, min_length=3)
    phone: str | None = Field(default=None, min_length=10)
    address: str | None = None
    password: str | None = Field(default=None, min_length=6)
    role: RoleLiteral | None = None
    branch: str | None = None
    department: str | None = None
    shop: str | None = None

    @field_validator("name", "email", "phone", "address", "branch", "department", "shop")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class UserActiveStatus(BaseModel):
    active: bool
