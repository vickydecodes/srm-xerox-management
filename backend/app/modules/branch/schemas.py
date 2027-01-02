from pydantic import BaseModel, Field, field_validator


class BranchCreate(BaseModel):
    name: str = Field(min_length=2)
    code: str = Field(min_length=1)

    @field_validator("name", "code")
    @classmethod
    def strip_whitespace(cls, v: str) -> str:
        return v.strip()


class BranchUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2)
    code: str | None = Field(default=None, min_length=1)

    @field_validator("name", "code")
    @classmethod
    def strip_whitespace(cls, v: str | None) -> str | None:
        return v.strip() if v is not None else None


class BranchActiveStatus(BaseModel):
    active: bool
