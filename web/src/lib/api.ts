const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

function getTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("fintrack_tokens");
  return raw ? (JSON.parse(raw) as Tokens) : null;
}

function setTokens(tokens: Tokens | null) {
  if (typeof window === "undefined") return;
  if (tokens) {
    localStorage.setItem("fintrack_tokens", JSON.stringify(tokens));
  } else {
    localStorage.removeItem("fintrack_tokens");
  }
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

async function refreshAccessToken(): Promise<Tokens | null> {
  const tokens = getTokens();
  if (!tokens) return null;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  });
  if (!res.ok) {
    setTokens(null);
    return null;
  }
  const next = (await res.json()) as Tokens;
  setTokens(next);
  return next;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const tokens = getTokens();
  const doFetch = (accessToken?: string) =>
    fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...options.headers,
      },
    });

  let res = await doFetch(tokens?.accessToken);

  if (res.status === 401 && tokens) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await doFetch(refreshed.accessToken);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? "Request failed", data.details);
  }
  return data as T;
}

export { getTokens, setTokens, ApiError };
