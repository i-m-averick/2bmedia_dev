export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isJson: boolean;
  errorMessage: string;
}

export async function parseJsonSafe<T>(resp: Response): Promise<{ data: T | null; isJson: boolean }> {
  const text = await resp.text();
  if (!text) return { data: null, isJson: true };
  try {
    return { data: JSON.parse(text) as T, isJson: true };
  } catch {
    return { data: null, isJson: false };
  }
}

export async function adminFetchJson<T>(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<SafeJsonResult<T>> {
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const resp = await fetch(url, { ...options, headers });
  const { data, isJson } = await parseJsonSafe<T & { error?: string }>(resp);
  const errorMessage = !resp.ok
    ? data?.error || (isJson ? `Ошибка запроса (HTTP ${resp.status})` : `Ошибка сервера (HTTP ${resp.status})`)
    : '';
  return {
    ok: resp.ok,
    status: resp.status,
    data,
    isJson,
    errorMessage,
  };
}
