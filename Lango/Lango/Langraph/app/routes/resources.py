from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import os

from app.models.resource_models import ResourceCreate
from app.nodes.url_verification_node import verify_url_validity
from supabase import create_client

router = APIRouter(prefix="/v1/resources", tags=["Alumni Resources"])

# Lazily initialize Supabase client
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
_supabase = None

def get_supabase():
    global _supabase
    if _supabase is None:
        if not SUPABASE_URL or not SUPABASE_KEY:
            raise RuntimeError("Supabase credentials missing from env")
        _supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    return _supabase

import uuid
from datetime import datetime

MOCK_DB = [
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "leetcode",
        "url": "https://leetcode.com/problems/lru-cache/",
        "description": "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache. Very common in phone screens.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "article",
        "url": "https://blog.alexdevero.com/system-design-interview-concepts/",
        "description": "Top 10 system design concepts for modern distributed systems. Great refresher.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "github",
        "url": "https://github.com/kdn251/interviews",
        "description": "A comprehensive list of algorithms and data structures for software engineering interviews.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "custom_question",
        "url": None,
        "description": "JPMorgan Chase Interview: How would you design a scalable rate limiter for a trading API? What happens if Redis fails?",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "leetcode",
        "url": "https://leetcode.com/problems/merge-k-sorted-lists/",
        "description": "Classic divide and conquer problem. Often asked at Microsoft and Amazon. Practice using Priority Queues.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "article",
        "url": "https://martinfowler.com/articles/microservices.html",
        "description": "Martin Fowler's foundational guide to Microservices. Essential reading for backend engineering roles.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "github",
        "url": "https://github.com/doocs/leetcode",
        "description": "Multiple language solutions for almost every LeetCode problem. Very helpful when you get stuck.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "custom_question",
        "url": None,
        "description": "Cisco Interview: Explain the difference between TCP and UDP, and in what scenario you would choose UDP over TCP for a real-time messaging application.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "leetcode",
        "url": "https://leetcode.com/problems/word-ladder/",
        "description": "Great graph problem. Be prepared to implement BFS and explain the time complexity.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "article",
        "url": "https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/",
        "description": "Understanding the CAP theorem is critical for answering system design questions accurately.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "leetcode",
        "url": "https://leetcode.com/problems/two-sum/",
        "description": "A classic Amazon interview question. Make sure to understand the O(n) hash map approach.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "article",
        "url": "https://bytebytego.com/courses/system-design-interview/scale-from-zero-to-millions-of-users",
        "description": "Excellent system design primer for SWE II roles at Google and Meta.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "github",
        "url": "https://github.com/donnemartin/system-design-primer",
        "description": "The ultimate resource for preparing for system design interviews. Highly recommended by PES alumni.",
        "created_at": datetime.utcnow().isoformat()
    },
    {
        "id": str(uuid.uuid4()),
        "alumni_id": "00000000-0000-0000-0000-000000000000",
        "company_id": None,
        "resource_type": "custom_question",
        "url": None,
        "description": "Walmart Labs Interview: Given a binary tree, print its bottom view. What edge cases did you miss?",
        "created_at": datetime.utcnow().isoformat()
    }
]

@router.post("/add")
async def add_resource(resource: ResourceCreate):
    """
    Validates URL and inserts a new resource linked to an alumni.
    """
    # 1. Verify URL using the lightweight agent node
    url_str = str(resource.url) if resource.url else None
    if url_str:
        is_valid = await verify_url_validity(url_str)
        if not is_valid:
            raise HTTPException(status_code=400, detail="The provided URL is unreachable or invalid.")
    
    data = {
        "alumni_id": resource.alumni_id,
        "company_id": resource.company_id,
        "resource_type": resource.resource_type.value,
        "url": url_str,
        "description": resource.description,
    }
    data = {k: v for k, v in data.items() if v is not None}
    
    # 2. Insert into Supabase (Fallback to Mock DB)
    try:
        supabase = get_supabase()
        response = supabase.table("resources").insert(data).execute()
        if not response.data:
            raise Exception("Failed to insert resource.")
        return {"status": "success", "data": response.data[0]}
    except Exception as e:
        # Fallback to Mock DB if table doesn't exist
        mock_entry = {
            "id": str(uuid.uuid4()),
            "created_at": datetime.utcnow().isoformat(),
            **data
        }
        MOCK_DB.insert(0, mock_entry)
        return {"status": "success", "data": mock_entry}

@router.get("/")
async def get_resources(
    resource_type: Optional[str] = Query(None, description="Filter by resource type"),
    company_id: Optional[str] = Query(None, description="Filter by company ID")
):
    """
    Fetches resources with optional filtering.
    """
    try:
        supabase = get_supabase()
        query = supabase.table("resources").select("*")
        
        if resource_type:
            query = query.eq("resource_type", resource_type)
        if company_id:
            query = query.eq("company_id", company_id)
            
        response = query.order("created_at", desc=True).execute()
        return {"status": "success", "data": response.data}
    except Exception as e:
        # Fallback to Mock DB if table doesn't exist
        results = MOCK_DB
        if resource_type:
            results = [r for r in results if r["resource_type"] == resource_type]
        if company_id:
            results = [r for r in results if r.get("company_id") == company_id]
            
        return {"status": "success", "data": results}
