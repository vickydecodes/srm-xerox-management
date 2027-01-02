from typing import Any, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator

PaperSizeLiteral = Literal[
    "80mm",
    "110mm",
    "A4",
    "A4 Portrait",
    "A4 Landscape",
    "A5",
    "A5 Portrait",
    "A5 Landscape",
    "Custom",
]


class SettingUpdate(BaseModel):
    shop: str | None = None
    srmCollegeEmail: EmailStr | None = None
    pdfTitle: str | None = Field(default=None, min_length=1, max_length=200)
    pdfPaperSize: PaperSizeLiteral | None = None
    pdfMargin: float | None = Field(default=None, ge=0, le=100)
    pdfLogoSize: float | None = Field(default=None, ge=5, le=150)
    pdfCustomWidth: float | None = Field(default=None, ge=20, le=1000)
    pdfCustomHeight: float | None = Field(default=None, ge=20, le=2000)

    @field_validator("shop", "srmCollegeEmail", "pdfTitle", "pdfPaperSize", mode="before")
    @classmethod
    def strip_and_empty_to_none(cls, v: Any) -> Any:
        if isinstance(v, str):
            v = v.strip()
            return v if v else None
        return v
