"""
Semantic Intelligence API Routes
=================================

Endpoints:
  POST /v1/analytics/semantic-search    — Natural language company search
  GET  /v1/analytics/clusters           — Compute & return company clusters
  GET  /v1/analytics/clusters?embed=1   — Include 2D coordinates for visualization
  POST /v1/analytics/embed-company      — Generate & store embedding for one company
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Any
import numpy as np

from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/v1/analytics", tags=["Semantic Intelligence"])


# --------------------------------------------------------------------------
# Request / Response Models
# --------------------------------------------------------------------------
class SemanticSearchRequest(BaseModel):
    query: str = Field(..., description="Natural language search query")
    match_threshold: float = Field(0.5, description="Minimum cosine similarity (0-1)")
    match_count: int = Field(10, description="Max results to return")


class EmbedCompanyRequest(BaseModel):
    company_id: int = Field(..., description="ID of the company in Supabase")
    golden_record: dict[str, Any] = Field(..., description="The full golden record dict")


class ClusterResponse(BaseModel):
    clusters: list[dict[str, Any]]
    num_clusters: int
    total_companies: int


# --------------------------------------------------------------------------
# Endpoints
# --------------------------------------------------------------------------
@router.post("/semantic-search")
async def semantic_search(request: SemanticSearchRequest):
    """Vector-based Semantic Search across all embedded companies."""
    try:
        results = await analytics_service.semantic_search(
            query=request.query,
            threshold=request.match_threshold,
            limit=request.match_count,
        )
        return {"results": results, "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Semantic search failed: {e}")


@router.get("/clusters")
async def get_clusters(num_clusters: int = 5, embed: int = 0):
    """
    Descriptive + Predictive Analytics.
    Returns clustered companies with viability scores.
    If embed=1, also returns 2D coordinates for visualization.
    """
    try:
        # 1. Fetch all companies with embeddings
        companies = await analytics_service.fetch_all_embeddings()
        if not companies:
            return {
                "clusters": [],
                "num_clusters": 0,
                "total_companies": 0,
                "message": "No companies with embeddings found. Run the LangGraph pipeline to generate company data first.",
            }

        # 2. Cluster them
        clustered = analytics_service.cluster_companies(companies, num_clusters)

        # 3. Add viability scores
        scored = analytics_service.calculate_viability_scores(clustered)

        # 4. Optionally compute 2D projection for frontend graph
        if embed == 1 and len(companies) >= 2:
            try:
                # Refetch raw embeddings for projection before they were popped
                raw = await analytics_service.fetch_all_embeddings()
                vectors = np.array([c["embedding"] for c in raw])
                # Simple PCA-like projection to 2D using SVD
                centered = vectors - vectors.mean(axis=0)
                U, S, Vt = np.linalg.svd(centered, full_matrices=False)
                coords_2d = (U[:, :2] * S[:2]).tolist()
                for i, comp in enumerate(scored):
                    if i < len(coords_2d):
                        comp["x"] = round(coords_2d[i][0] * 100, 2)
                        comp["y"] = round(coords_2d[i][1] * 100, 2)
            except Exception as proj_err:
                print(f"[Analytics] 2D projection failed (non-fatal): {proj_err}")

        return {
            "clusters": scored,
            "num_clusters": len(set(c.get("cluster_id", 0) for c in scored)),
            "total_companies": len(scored),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clustering failed: {e}")


@router.post("/embed-company")
async def embed_company(request: EmbedCompanyRequest):
    """Generate and store an embedding for a single company."""
    try:
        embedding = await analytics_service.embed_golden_record(request.golden_record)
        stored = await analytics_service.store_embedding(request.company_id, embedding)
        return {
            "company_id": request.company_id,
            "embedded": True,
            "stored": stored,
            "dimensions": len(embedding),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding failed: {e}")
