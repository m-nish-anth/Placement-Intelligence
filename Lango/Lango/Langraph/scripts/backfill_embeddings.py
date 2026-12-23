import asyncio
import os
import sys
from dotenv import load_dotenv

# Ensure we can import app modules
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.analytics_service import analytics_service
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Missing Supabase credentials")
    sys.exit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

async def backfill_embeddings():
    print("Fetching companies from Supabase...")
    # Get companies where embedding is null
    response = supabase.table("companies").select("*").is_("embedding", "null").execute()
    
    companies = response.data
    if not companies:
        print("No companies need embedding (or no companies exist).")
        return
        
    print(f"Found {len(companies)} companies that need embeddings. Starting backfill...")
    
    for i, company in enumerate(companies):
        company_id = company["company_id"]
        name = company["name"]
        print(f"[{i+1}/{len(companies)}] Embedding {name} (ID: {company_id})...")
        
        try:
            # Reconstruct a simplified golden record format for the embedder
            golden_record = {
                "company_id": company_id,
                "name": name,
                "description": company.get("description", ""),
                "tags": company.get("tags", []),
                "industry": company.get("industry", ""),
                "business_model": company.get("business_model", ""),
                "core_technologies": company.get("core_technologies", []),
                "main_products": company.get("main_products", []),
                "company_type": company.get("company_type", ""),
                "metrics": company.get("metrics", {})
            }
            
            embedding = await analytics_service.embed_golden_record(golden_record)
            await analytics_service.store_embedding(company_id, embedding)
            print(f"  ✓ Success: {name}")
        except Exception as e:
            print(f"  ✗ Failed to embed {name}: {e}")
            
    print("Backfill complete!")

if __name__ == "__main__":
    asyncio.run(backfill_embeddings())
