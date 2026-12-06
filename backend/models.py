from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Status = Literal["Submitted", "In progress", "Resolved"]
Priority = Literal["low", "normal", "high"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class CreateRequest(Input):
    title: str = Field(min_length=1, max_length=80)
    description: str = Field(min_length=1, max_length=500)
    category_id: int = Field(gt=0, strict=True)


class ChangeStatus(Input):
    status: Status


class CategorySetting(Input):
    default_priority: Priority


class Event(Input):
    name: Literal["dashboard_view", "request_detail_view"]
    request_id: int | None = Field(default=None, gt=0, strict=True)
