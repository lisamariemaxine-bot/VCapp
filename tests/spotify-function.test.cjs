const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync('supabase/functions/spotify/index.ts', 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const id = '11dFghVXANMlKmJXsNCbNl';
const raw = { id, name: 'Song', artists: [{ name: 'Artist' }], album: { name: 'Album', images: [{ url: 'https://i.scdn.co/image/cover', width: 300 }] } };
function setup(api, options = {}) {
  const calls = [];
  const logs = [];
  const env = { SUPABASE_URL: 'https://test.supabase.co', SUPABASE_ANON_KEY: 'public-key', SPOTIFY_CLIENT_ID: 'server-id', SPOTIFY_CLIENT_SECRET: 'server-secret', ...options.env };
  const context = { exports: {}, Response, Request, URLSearchParams, AbortSignal, Date, btoa,
    console: { info: (entry) => logs.push(entry) },
    Deno: { env: { get: (key) => env[key] }, serve() {} },
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (url.endsWith('/auth/v1/user')) return Response.json(options.invalidAuth ? { error: 'invalid' } : { id: 'user-a' }, { status: options.invalidAuth ? 401 : 200 });
      if (url.includes('/api/token') && options.tokenError) throw options.tokenError;
      if (url.includes('/api/token')) return Response.json({ access_token: 'server-token', expires_in: 3600 });
      return api(url, init);
    },
  };
  vm.runInNewContext(code, context);
  return { calls, logs, run: (body, authorization = 'Bearer user-token') => context.exports.handler(new Request('https://test/spotify', {
    method: 'POST', headers: authorization ? { Authorization: authorization } : {}, body: JSON.stringify(body),
  })) };
}
test('temporary diagnostics log only secret presence booleans, even before authentication', async () => {
  for (const env of [{}, { SPOTIFY_CLIENT_ID: undefined }, { SPOTIFY_CLIENT_SECRET: '' }]) {
    const s = setup(() => { throw new Error('Spotify should not be called'); }, { env });
    assert.equal((await s.run({ action: 'search', query: 'song' }, '')).status, 401);
    assert.equal(s.logs.length, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(s.logs[0])), {
      SPOTIFY_CLIENT_ID: !Object.hasOwn(env, 'SPOTIFY_CLIENT_ID'),
      SPOTIFY_CLIENT_SECRET: !Object.hasOwn(env, 'SPOTIFY_CLIENT_SECRET'),
    });
    assert.ok(Object.values(s.logs[0]).every((value) => typeof value === 'boolean'));
    assert.doesNotMatch(JSON.stringify(s.logs), /server-id|server-secret|user-token/);
  }
});
test('rejects missing or invalid user authentication before Spotify calls', async () => {
  for (const invalidAuth of [false, true]) {
    const s = setup(() => { throw new Error('Spotify should not be called'); }, { invalidAuth });
    assert.equal((await s.run({ action: 'search', query: 'song' }, invalidAuth ? 'Bearer bad' : '')).status, 401);
    assert.ok(s.calls.every((call) => call.url.endsWith('/auth/v1/user')));
  }
});
test('search normalizes metadata, keeps credentials server-side, reuses token', async () => {
  const s = setup((url) => {
    assert.ok(url.includes('limit=10') && url.includes('market=BE'));
    return Response.json({ tracks: { items: [raw, null], next: null } });
  });
  for (let i = 0; i < 2; i++) {
    const response = await s.run({ action: 'search', query: 'Song & Artist', offset: 0 });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.tracks[0].artists, 'Artist');
    assert.equal(body.tracks[0].artwork, raw.album.images[0].url);
    assert.equal(body.tracks.length, 1);
    assert.doesNotMatch(JSON.stringify(body), /server-token|server-secret/);
  }
  assert.equal(s.calls.filter((call) => call.url.includes('/api/token')).length, 1);
});
test('rejects invalid actions, oversized batches, and search offsets', async () => {
  const s = setup(() => { throw new Error('Unexpected Spotify call'); });
  for (const body of [{ action: 'proxy', url: 'https://example.com' }, { action: 'tracks', ids: ['bad'] }, { action: 'tracks', ids: Array(11).fill(id) }, { action: 'search', query: 'x', offset: 1000 }]) {
    assert.equal((await s.run(body)).status, 400);
  }
});
test('missing secrets produces an actionable configuration error', async () => {
  const s = setup(() => {}, { env: { SPOTIFY_CLIENT_SECRET: '' } });
  assert.equal((await s.run({ action: 'search', query: 'song' })).status, 503);
});
test('expired Spotify token is renewed once', async () => {
  let count = 0;
  const s = setup(() => ++count === 1 ? new Response('', { status: 401 }) : Response.json({ tracks: { items: [raw], next: null } }));
  assert.equal((await s.run({ action: 'search', query: 'song' })).status, 200);
  assert.equal(s.calls.filter((call) => call.url.includes('/api/token')).length, 2);
});
test('rate limit conveys retry interval and avoids immediate upstream retry', async () => {
  let count = 0;
  const s = setup(() => { count++; return new Response('', { status: 429, headers: { 'Retry-After': '30' } }); });
  for (let i = 0; i < 2; i++) {
    const response = await s.run({ action: 'search', query: 'song' });
    assert.equal(response.status, 429);
    assert.ok((await response.json()).retryAfter > 0);
  }
  assert.equal(count, 1);
});
test('missing tracks are omitted; relinked tracks retain favourite ID', async () => {
  const missing = '0000000000000000000000';
  const s = setup((url) => url.includes(missing) ? new Response('', { status: 404 }) : Response.json({ ...raw, id: '1111111111111111111111' }));
  const response = await s.run({ action: 'tracks', ids: [id, missing] });
  const body = await response.json();
  assert.equal(body.tracks.length, 1);
  assert.equal(body.tracks[0].id, id);
  assert.equal(body.tracks[0].url, 'https://open.spotify.com/track/1111111111111111111111');
});
test('upstream failures never leak details', async () => {
  const s = setup(() => { throw new Error('server-secret'); });
  const response = await s.run({ action: 'search', query: 'song' });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /server-secret/);
});

test('diagnostics identify authorization and network failures without leaking secrets', async () => {
  for (const stage of ['spotify_authorization', 'spotify_request']) {
    const failure = new TypeError('server-secret server-token user-token');
    const s = setup(() => { throw failure; }, stage === 'spotify_authorization' ? { tokenError: failure } : {});
    const response = await s.run({ action: 'search', query: 'song' });
    assert.equal(response.status, 502);
    const body = await response.text();
    assert.match(body, new RegExp(stage));
    assert.match(body, /type_or_network_error/);
    const log = s.logs.find((entry) => entry.event === 'spotify_failure');
    assert.equal(log.stage, stage);
    assert.doesNotMatch(body + JSON.stringify(s.logs), /server-secret|server-token|user-token/);
  }
});

test('403 explains Spotify rejection while redacting credentials and tokens', async () => {
  const s = setup(() => Response.json({ error: { message: 'Restriction: server-secret server-id server-token Bearer unknown-token' } }, { status: 403 }));
  const response = await s.run({ action: 'search', query: 'private search' });
  assert.equal(response.status, 403);
  const text = await response.text();
  assert.match(text, /Restriction/);
  assert.doesNotMatch(text + JSON.stringify(s.logs), /server-secret|server-id|server-token|unknown-token|private search/);
  assert.equal(s.logs.find((entry) => entry.event === 'spotify_access_denied').endpoint, 'search');
});
test('403 without JSON preserves denial status', async () => {
  const s = setup(() => new Response('<html>Forbidden</html>', { status: 403 }));
  const response = await s.run({ action: 'search', query: 'song' });
  assert.equal(response.status, 403);
  assert.match(await response.text(), /Forbidden/);
});

test('403 plain-text explanations are preserved and secrets are redacted', async () => {
  const s = setup(() => new Response('Developer access restricted. server-secret server-token', { status: 403 }));
  const response = await s.run({ action: 'search', query: 'song' });
  const body = await response.text();
  assert.equal(response.status, 403);
  assert.match(body, /Developer access restricted/);
  assert.doesNotMatch(body + JSON.stringify(s.logs), /server-secret|server-token/);
  assert.equal(s.logs.find((entry) => entry.event === 'spotify_access_denied').format, 'text');
});
test('403 empty responses remain explicit and alternative JSON errors are read', async () => {
  for (const [body, expected] of [['', /empty response/], [JSON.stringify({ error_description: 'App disabled' }), /App disabled/]]) {
    const s = setup(() => new Response(body, { status: 403 }));
    const response = await s.run({ action: 'search', query: 'song' });
    assert.equal(response.status, 403);
    assert.match(await response.text(), expected);
  }
});
