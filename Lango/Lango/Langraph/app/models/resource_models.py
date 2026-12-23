from pydantic import BaseModel, HttpUrl, Field
from typing import Optional
from enum import Enum

class ResourceType(str, Enum):
    leetcode = "leetcode"
    github = "github"
    article = "article"
    custom_question = "custom_question"

class ResourceCreate(BaseModel):
    alumni_id: str = Field(..., description="UUID of the alumni user")
    company_id: Optional[str] = Field(None, description="UUID of the target company, if any")
    resource_type: ResourceType = Field(..., description="Type of the resource")
    url: Optional[HttpUrl] = Field(None, description="The URL of the resource")
    description: str = Field(..., description="Description or context of the resource")
