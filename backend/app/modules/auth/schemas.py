from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    login_id: str = Field(min_length=3)
    password: str = Field(min_length=1)
    rememberMe: bool = False


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=1)
    newPassword: str = Field(min_length=6)


class AdminResetPasswordRequest(BaseModel):
    targetId: str = Field(min_length=1)
    newPassword: str = Field(min_length=6)
