// Server-only: no Spotify credentials or access tokens are returned to the app.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
class ApiError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) { super(message); }
}
// Log only fixed diagnostic codes: upstream errors can contain credentials.
async function diagnose<T>(stage: string, operation: () => Promise<T>): Promise<T> {
  try { return await operation(); } catch (error) {
    if (error instanceof ApiError) throw error;
    const name = error && typeof error === 'object' && 'name' in error ? error.name : '';
    const kind = name === 'TimeoutError' || name === 'AbortError' ? 'timeout'
      : name === 'SyntaxError' ? 'invalid_json'
      : name === 'InvalidCharacterError' ? 'invalid_characters'
      : name === 'TypeError' ? 'type_or_network_error' : 'unexpected_error';
    console.info({ event: 'spotify_failure', stage, kind });
    throw new ApiError(502, `Music service failed at ${stage} (${kind}). Please try again.`);
  }
}
let token: { value: string; expires: number } | undefined;
let tokenRequest: Promise<string> | undefined;
let blockedUntil = 0;
const reply = (body: unknown, status = 200, retryAfter?: number) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}) },
});

function checkRateLimit(response: Response) {
  if (response.status !== 429) return;
  const seconds = Number(response.headers.get('Retry-After'));
  const wait = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
  blockedUntil = Date.now() + wait * 1000;
  throw new ApiError(429, `Spotify is busy. Try again in ${wait} seconds.`, wait);
}

async function getToken(): Promise<string> {
  if (token && token.expires > Date.now()) return token.value;
  if (tokenRequest) return tokenRequest;
  tokenRequest = diagnose('spotify_authorization', async () => {
    const id = Deno.env.get('SPOTIFY_CLIENT_ID');
    const secret = Deno.env.get('SPOTIFY_CLIENT_SECRET');
    if (!id || !secret) throw new ApiError(503, 'Spotify is not configured on the server yet.');
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(10000),
    });
    checkRateLimit(response);
    if (!response.ok) throw new ApiError(502, 'Spotify authorization failed. Check the server credentials.');
    const data = await response.json();
    if (typeof data.access_token !== 'string' || typeof data.expires_in !== 'number') {
      throw new ApiError(502, 'Spotify returned an invalid authorization response.');
    }
    token = { value: data.access_token, expires: Date.now() + Math.max(0, data.expires_in - 60) * 1000 };
    return token.value;
  });
  try { return await tokenRequest; } finally { tokenRequest = undefined; }
}

async function spotify(path: string, retry = true): Promise<unknown> {
  if (blockedUntil > Date.now()) {
    const seconds = Math.ceil((blockedUntil - Date.now()) / 1000);
    throw new ApiError(429, `Spotify is busy. Try again in ${seconds} seconds.`, seconds);
  }
  const accessToken = await getToken();
  const response = await diagnose('spotify_request', () => fetch(`https://api.spotify.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000),
  }));
  if (response.status === 401 && retry) {
    if (token?.value === accessToken) token = undefined;
    return spotify(path, false);
  }
  checkRateLimit(response);
  if (response.status === 404) return null;
  if (response.status === 403) {
    // Spotify can return plain text (or an HTML gateway error), not just JSON.
    // Never log headers, raw response objects, or unredacted response bodies.
    const raw = await response.text().catch(() => '');
    let detail = '';
    let format = 'empty';
    if (raw.trim()) {
      try {
        const payload = JSON.parse(raw);
        const candidates = [payload?.error?.message, payload?.error_description, payload?.message,
          typeof payload?.error === 'string' ? payload.error : null,
          typeof payload === 'string' ? payload : null];
        detail = candidates.find((value) => typeof value === 'string' && value.trim()) ?? '';
        format = 'json';
      } catch {
        format = /<\/?(?:html|body|head|!doctype)\b/i.test(raw) ? 'html' : 'text';
        detail = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]*>/g, ' ');
      }
    }
    if (!detail.trim()) detail = `Spotify returned HTTP 403 (${format} response) without an explanation.`;
    const id = Deno.env.get('SPOTIFY_CLIENT_ID') ?? '';
    const secret = Deno.env.get('SPOTIFY_CLIENT_SECRET') ?? '';
    const sensitive = [accessToken, id, secret, id && secret ? btoa(`${id}:${secret}`) : ''];
    for (const value of sensitive.filter(Boolean).sort((a, b) => b.length - a.length)) {
      detail = detail.split(value).join('[redacted]');
    }
    detail = detail.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
      .replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
    console.info({ event: 'spotify_access_denied', status: 403,
      endpoint: path.startsWith('search?') ? 'search' : 'track', format, detail });
    throw new ApiError(403, `Spotify denied access: ${detail}`);
  }
  if (!response.ok) throw new ApiError(502, 'Spotify could not load music. Please try again.');
  return diagnose('spotify_response', () => response.json());
}

type RawTrack = {
  id: string; name: string; artists: { name: string }[];
  album: { name: string; images: { url: string; width: number }[] };
};
function track(raw: unknown) {
  const item = raw as RawTrack | null;
  if (!item || !/^[A-Za-z0-9]{22}$/.test(item.id) || typeof item.name !== 'string' || !Array.isArray(item.artists)) return null;
  const images = item.album?.images ?? [];
  const cover = images.find((image) => image.width >= 200 && image.width <= 400) ?? images[0];
  return {
    id: item.id, name: item.name, artists: item.artists.map((artist) => artist.name).join(', '),
    album: item.album?.name ?? '', artwork: cover?.url?.startsWith('https://') ? cover.url : null,
    url: `https://open.spotify.com/track/${item.id}`,
  };
}

export async function handler(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (request.method !== 'POST') return reply({ error: 'Use POST.' }, 405);
  // TEMPORARY diagnostics: remove after verifying the deployed runtime.
  // Log only presence booleans, never credentials, tokens, or request headers.
  console.info({
    SPOTIFY_CLIENT_ID: Boolean(Deno.env.get('SPOTIFY_CLIENT_ID')),
    SPOTIFY_CLIENT_SECRET: Boolean(Deno.env.get('SPOTIFY_CLIENT_SECRET')),
  });
  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) throw new ApiError(401, 'Please log in to search music.');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) throw new ApiError(503, 'The server authentication configuration is missing.');
    // Validate with Supabase Auth; decoding a JWT alone does not verify its signature.
    const userResponse = await diagnose('session_verification', () => fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: authorization, apikey: anonKey }, signal: AbortSignal.timeout(10000),
    }));
    if (!userResponse.ok) throw new ApiError(userResponse.status >= 500 ? 503 : 401,
      userResponse.status >= 500 ? 'Sign-in verification is temporarily unavailable.' : 'Your session expired. Please log in again.');
    const user = await diagnose('session_response', () => userResponse.json());
    if (!user.id || user.is_anonymous) throw new ApiError(401, 'Please log in to search music.');
    const text = await request.text();
    if (text.length > 4096) throw new ApiError(400, 'Request is too large.');
    let body;
    try { body = JSON.parse(text); } catch { throw new ApiError(400, 'Invalid JSON request.'); }
    if (!body || typeof body !== 'object') throw new ApiError(400, 'Invalid request.');
    const market = Deno.env.get('SPOTIFY_MARKET') ?? 'BE';
    if (!/^[A-Z]{2}$/.test(market)) throw new ApiError(503, 'Set a valid two-letter SPOTIFY_MARKET on the server.');
    if (body.action === 'search') {
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      const offset = body.offset ?? 0;
      if (!query || query.length > 200 || !Number.isInteger(offset) || offset < 0 || offset > 990) throw new ApiError(400, 'Enter a search of 1–200 characters and a valid page.');
      const params = new URLSearchParams({ q: query, type: 'track', market, limit: '10', offset: String(offset) });
      const data = await spotify(`search?${params}`) as { tracks?: { items?: unknown[]; next?: string | null } } | null;
      if (!data?.tracks || !Array.isArray(data.tracks.items)) throw new ApiError(502, 'Spotify returned an invalid search response.');
      return reply({ tracks: data.tracks.items.map(track).filter(Boolean), hasMore: !!data.tracks.next && offset < 990 });
    }
    if (body.action === 'tracks') {
      if (!Array.isArray(body.ids) || body.ids.length > 10 || body.ids.some((id: unknown) => typeof id !== 'string' || !/^[A-Za-z0-9]{22}$/.test(id))) throw new ApiError(400, 'Provide up to 10 valid track IDs.');
      // Individual track endpoint also works for apps without the legacy batch endpoint.
      const tracks = [];
      for (const id of [...new Set<string>(body.ids)]) {
        const data = track(await spotify(`tracks/${id}?market=${market}`));
        // Keep the requested ID as the favourite key if Spotify relinks the track.
        if (data) tracks.push({ ...data, id });
      }
      return reply({ tracks, hasMore: false });
    }
    throw new ApiError(400, 'Unknown action.');
  } catch (error) {
    if (error instanceof ApiError) return reply({ error: error.message, retryAfter: error.retryAfter }, error.status, error.retryAfter);
    console.info({ event: 'spotify_failure', stage: 'request_processing', kind: 'unexpected_error' });
    // Never return raw upstream errors, headers or credentials.
    return reply({ error: 'Music service is temporarily unavailable. Please try again.' }, 502);
  }
}
Deno.serve(handler);
