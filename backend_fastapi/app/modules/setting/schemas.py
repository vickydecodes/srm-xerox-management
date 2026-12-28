from pydantic import BaseModel


class SettingUpdate(BaseModel):
    shop: str | None = None
    srmCollegeEmail: str | None = None
    pdfTitle: str | None = None
    pdfPaperSize: str | None = None
    pdfMargin: float | None = None
    pdfLogoSize: float | None = None
    pdfCustomWidth: float | None = None
    pdfCustomHeight: float | None = None
