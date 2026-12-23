export const API_BASE = "/api/v1/resources";

export interface Resource {
  id: string;
  alumni_id: string;
  company_id?: string;
  resource_type: "leetcode" | "github" | "article" | "custom_question";
  url?: string;
  description: string;
  created_at: string;
}

export async function fetchResources(filters?: { resource_type?: string; company_id?: string }): Promise<Resource[]> {
  const params = new URLSearchParams();
  if (filters?.resource_type) params.append("resource_type", filters.resource_type);
  if (filters?.company_id) params.append("company_id", filters.company_id);
  
  const url = `${API_BASE}/${params.toString() ? '?' + params.toString() : ''}`;
  
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch resources");
  const data = await res.json();
  return data.data || [];
}

export async function addResource(resource: Omit<Resource, "id" | "created_at">): Promise<Resource> {
  const res = await fetch(`${API_BASE}/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(resource),
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Failed to add resource");
  
  return data.data;
}
