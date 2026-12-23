import httpx

async def verify_url_validity(url: str) -> bool:
    """
    Lightweight agent/node to verify if a URL is valid and reachable.
    Returns True if the URL is reachable (HTTP < 400) or if the URL is empty.
    """
    if not url:
        return True  # Empty URLs (e.g., custom_question) are trivially valid

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.head(url, follow_redirects=True)
            if response.status_code < 400:
                return True
            
            # Fallback to GET if HEAD is not allowed
            response = await client.get(url, follow_redirects=True)
            return response.status_code < 400
    except Exception as e:
        print(f"URL Verification Failed for {url}: {e}")
        return False
