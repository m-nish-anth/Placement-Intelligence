"""
Semantic Intelligence Analytics Service
========================================

Handles:
- Vector embedding generation using OpenAI text-embedding-3-small
- K-Means clustering for innovation pattern detection
- Predictive viability scoring based on cluster features
- Strategic AI-powered recommendations via LLM
"""

import os
import json
import numpy as np
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.feature_extraction.text import HashingVectorizer
from supabase import create_client, Client

# --------------------------------------------------------------------------
# Supabase client (reuse from env)
# --------------------------------------------------------------------------
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

_supabase: Client | None = None
if SUPABASE_URL and SUPABASE_KEY:
    try:
        _supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as e:
        print(f"[Analytics] Warning: Supabase init failed: {e}")


class AnalyticsService:
    """Singleton service for semantic intelligence operations."""

    def __init__(self):
        # Fallback to local deterministic hashing for embeddings since API quotas are exceeded.
        # This allows the UI, clustering, and vector search to work based on token overlap.
        self.vectorizer = HashingVectorizer(n_features=1536, norm='l2')

    # ------------------------------------------------------------------
    # Embedding Generation
    # ------------------------------------------------------------------
    def _build_embedding_text(self, record: dict) -> str:
        """Flatten a golden record into a rich text paragraph for embedding."""
        parts = []
        # Pull the most semantically meaningful fields
        for key in [
            "Company Name", "Short Name", "Sector / Industry", "Sub-Sector",
            "Nature of Company", "Key Offerings", "Products/Services",
            "Clients", "Revenue Model", "Technology Stack", "Glassdoor Rating",
            "Awards / Recognitions", "HQ Location", "Employee Size",
            "CEO Name", "Countries Operating In", "ESG Policy Summary",
            "Innovation Areas", "Key Differentiators",
        ]:
            val = record.get(key)
            if val and str(val).strip().lower() not in ("", "n/a", "none", "null"):
                parts.append(f"{key}: {val}")
        return ". ".join(parts) if parts else json.dumps(record, default=str)[:8000]

    async def generate_embedding(self, text: str) -> list[float]:
        """Convert text to a 1536-dim vector using local hashing vectorizer."""
        # The vectorizer returns a sparse matrix of shape (1, 1536), we convert to dense list
        vector = self.vectorizer.transform([text]).toarray()[0].tolist()
        return vector

    async def embed_golden_record(self, golden_record: dict) -> list[float]:
        """Generate an embedding for a complete golden record."""
        text = self._build_embedding_text(golden_record)
        return await self.generate_embedding(text)

    # ------------------------------------------------------------------
    # Supabase Vector Operations
    # ------------------------------------------------------------------
    async def store_embedding(self, company_id: int, embedding: list[float]) -> bool:
        """Save the embedding vector to the companies table in Supabase."""
        if not _supabase:
            print("[Analytics] Supabase not available, skipping embedding store.")
            return False
        try:
            _supabase.table("companies").update(
                {"embedding": embedding}
            ).eq("company_id", company_id).execute()
            print(f"[Analytics] ✅ Stored embedding for company_id={company_id}")
            return True
        except Exception as e:
            print(f"[Analytics] ❌ Failed to store embedding: {e}")
            return False

    async def semantic_search(
        self, query: str, threshold: float = 0.5, limit: int = 10
    ) -> list[dict]:
        """Perform vector similarity search, with a fuzzy text fallback."""
        if not _supabase:
            return []
        try:
            results = []
            
            # 1. Try Vector Search first
            query_vector = await self.generate_embedding(query)
            response = _supabase.rpc("match_companies", {
                "query_embedding": query_vector,
                "match_threshold": threshold,
                "match_count": limit,
            }).execute()
            
            if response.data:
                results = response.data
            
            # 2. If vector search yielded poor results (due to HashingVectorizer limitations),
            # supplement with a true semantic search using Mistral LLM
            is_poor_match = len(results) < limit or (len(results) > 0 and results[0].get("similarity", 0) < 0.3)
            
            if is_poor_match:
                all_comps_resp = _supabase.table("companies").select("company_id, name, overview_text").execute()
                all_comps = all_comps_resp.data or []
                
                # Build context for LLM
                companies_context = []
                for c in all_comps:
                    desc = str(c.get("overview_text", ""))[:150]
                    companies_context.append(f"ID:{c['company_id']} | Name:{c['name']} | Desc:{desc}")
                    
                prompt = f"""You are a semantic search engine. The user searched for: "{query}"

Here is a list of companies:
{chr(10).join(companies_context)}

Analyze the wording and meaning of the user's search carefully.
Return ONLY a valid JSON list of company IDs that best match the semantic meaning of the query. Limit to top {limit} matches.
Return ONLY the JSON array, like this: [1, 5, 23]"""

                import urllib.request
                import json
                import os
                import re
                
                try:
                    mistral_key = os.getenv("MISTRAL_API_KEY", "dtntUjGliuPmu3ZohUvCWHAk2Q1MmkSo")
                    print(f"Triggering Mistral with key {mistral_key[:5]}...")
                    req = urllib.request.Request(
                        'https://api.mistral.ai/v1/chat/completions',
                        headers={
                            'Authorization': f'Bearer {mistral_key}',
                            'Content-Type': 'application/json'
                        },
                        data=json.dumps({
                            'model': 'mistral-small-latest',
                            'messages': [{'role': 'user', 'content': prompt}],
                            'temperature': 0.1
                        }).encode()
                    )
                    res = json.loads(urllib.request.urlopen(req, timeout=15).read().decode())
                    content = res['choices'][0]['message']['content']
                    print(f"Mistral Output: {content}")
                    
                    match = re.search(r'\[(.*?)\]', content, re.DOTALL)
                    if match:
                        ids_str = match.group(1).strip()
                        print(f"Mistral parsed IDs: {ids_str}")
                        if ids_str:
                            matched_ids = json.loads('[' + ids_str + ']')
                            existing_ids = {r["company_id"] for r in results}
                            
                            fallback_results = []
                            for cid in matched_ids:
                                if cid not in existing_ids:
                                    comp = next((c for c in all_comps if c["company_id"] == cid), None)
                                    if comp:
                                        fallback_results.append({
                                            "company_id": comp["company_id"],
                                            "name": comp["name"],
                                            "similarity": 0.95  # High confidence from LLM
                                        })
                                        existing_ids.add(cid)
                            
                            results.extend(fallback_results)
                except Exception as llm_err:
                    print(f"[Analytics] Mistral LLM fallback failed: {llm_err}")
            
            # Sort by similarity descending
            results.sort(key=lambda x: x["similarity"], reverse=True)
            print(f"Final results: {results[:limit]}")
            return results[:limit]
            
        except Exception as e:
            print(f"[Analytics] Semantic search error: {e}")
            return []

    async def fetch_all_embeddings(self) -> list[dict]:
        """Fetch all companies that have embeddings for clustering."""
        if not _supabase:
            return []
        try:
            response = _supabase.table("companies").select("company_id, name, embedding").execute()
            data = response.data or []
            return [c for c in data if c.get("embedding") is not None]
        except Exception as e:
            print(f"[Analytics] Failed to fetch embeddings: {e}")
            return []

    # ------------------------------------------------------------------
    # Descriptive Analytics — Clustering
    # ------------------------------------------------------------------
    def cluster_companies(
        self, companies: list[dict], num_clusters: int = 5
    ) -> list[dict]:
        """Apply K-Means clustering to company embeddings."""
        if not companies or len(companies) < 2:
            for c in companies:
                c["cluster_id"] = 0
            return companies

        parsed_vectors = []
        for c in companies:
            emb = c.get("embedding")
            if isinstance(emb, str):
                emb = json.loads(emb)
            parsed_vectors.append(emb)
        vectors = np.array(parsed_vectors)
        k = min(num_clusters, len(vectors))

        kmeans = KMeans(n_clusters=k, random_state=42, n_init="auto")
        labels = kmeans.fit_predict(vectors)

        # Calculate silhouette-like confidence (distance to own centroid)
        for i, comp in enumerate(companies):
            comp["cluster_id"] = int(labels[i])
            centroid = kmeans.cluster_centers_[labels[i]]
            dist = float(np.linalg.norm(vectors[i] - centroid))
            comp["cluster_confidence"] = round(max(0, 1 - dist) * 100, 1)
            # Remove raw embedding from response payload
            comp.pop("embedding", None)

        return companies

    # ------------------------------------------------------------------
    # Predictive Analytics — Viability Scoring
    # ------------------------------------------------------------------
    def calculate_viability_scores(self, clustered_data: list[dict]) -> list[dict]:
        """
        Assign a Predictive Viability Score (0-100) based on:
        - Cluster size (bigger cluster = more established pattern)
        - Cluster confidence (how close to centroid)
        """
        if not clustered_data:
            return clustered_data

        # Count cluster sizes
        cluster_sizes: dict[int, int] = {}
        for c in clustered_data:
            cid = c.get("cluster_id", 0)
            cluster_sizes[cid] = cluster_sizes.get(cid, 0) + 1

        max_size = max(cluster_sizes.values()) if cluster_sizes else 1

        for c in clustered_data:
            cid = c.get("cluster_id", 0)
            size_score = (cluster_sizes.get(cid, 1) / max_size) * 50
            confidence_score = c.get("cluster_confidence", 50) * 0.5
            c["viability_score"] = round(size_score + confidence_score, 1)

        return clustered_data


# Global singleton
analytics_service = AnalyticsService()
