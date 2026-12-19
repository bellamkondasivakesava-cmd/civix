export async function postJson<T = Record<string, any>>(
  url: string,
  body: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  const rawText = await res.text();
  let parsed: any = null;

  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    if (rawText.trim().startsWith('<')) {
      throw new Error(
        `Server returned an HTML response (HTTP ${res.status}). Please refresh the preview or check your API keys in Settings > Secrets.`,
      );
    }
    throw new Error(rawText || `Unexpected non-JSON response (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    throw new Error(
      parsed?.error || parsed?.message || `Request failed with status ${res.status}.`,
    );
  }

  return parsed as T;
}

export async function getJson<T = Record<string, any>>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  const rawText = await res.text();
  let parsed: any = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`Unexpected response (HTTP ${res.status}).`);
  }

  if (res.status === 429 || parsed?.quotaExceeded) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    throw new Error(parsed?.error || 'Google Maps Platform quota reached.');
  }

  if (!res.ok) {
    throw new Error(parsed?.error || parsed?.message || `Request failed (${res.status}).`);
  }

  return parsed as T;
}
