from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

Metric = Literal["moisture", "water_level", "ph", "nitrogen"]


class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class SensorInput(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    plot_name: str = Field(default="Lahan 1", min_length=1, max_length=80)
    metric: Metric
    value: float = Field(ge=-100000, le=100000)
    unit: str = Field(min_length=1, max_length=12)
    threshold_min: float = Field(ge=-100000, le=100000)
    threshold_max: float = Field(ge=-100000, le=100000)
    battery: int = Field(ge=0, le=100)
    history: list[float] = Field(default_factory=list, max_length=24)

    @model_validator(mode="after")
    def validate_thresholds(self):
        if self.threshold_min >= self.threshold_max:
            raise ValueError("Batas minimum harus lebih kecil dari batas maksimum.")
        return self


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    role: str
