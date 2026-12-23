/**
 * Semantic Intelligence Analytics Service
 * =========================================
 * Frontend client for the /v1/analytics backend endpoints.
 * Communicates through the Nginx reverse proxy at /api.
 */

const API_BASE = "/api/v1/analytics";

export interface SemanticSearchResult {
  company_id: number;
  name: string;
  similarity: number;
}

export interface ClusterCompany {
  company_id: number;
  name: string;
  cluster_id: number;
  cluster_confidence: number;
  viability_score: number;
  x?: number;
  y?: number;
}

export interface ClusterResponse {
  clusters: ClusterCompany[];
  num_clusters: number;
  total_companies: number;
  message?: string;
}

/**
 * Perform a semantic (vector) search against all embedded companies.
 */
export async function semanticSearch(
  query: string,
  threshold = 0.5,
  matchCount = 10
): Promise<SemanticSearchResult[]> {
  try {
    const res = await fetch(`${API_BASE}/semantic-search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        match_threshold: threshold,
        match_count: matchCount,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.results || [];
  } catch (err) {
    console.error("[Intelligence] Semantic search failed:", err);
    return [];
  }
}

/**
 * Fetch clustered company data with viability scores
 * and optional 2D coordinates for visualization.
 */
export async function fetchClusters(
  numClusters = 5,
  include2D = true
): Promise<ClusterResponse> {
  try {
    const embed = include2D ? 1 : 0;
    const res = await fetch(
      `${API_BASE}/clusters?num_clusters=${numClusters}&embed=${embed}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("[Intelligence] Cluster fetch failed:", err);
    return { clusters: [], num_clusters: 0, total_companies: 0 };
  }
}
