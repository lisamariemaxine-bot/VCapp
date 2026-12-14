# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Spotify music and favourites

The Spotify search screen (`src/components/spotify-search-screen.tsx`, not on a tab right
now; the tabs are vrienden, interesses and profiel) searches live Spotify songs and displays artists, albums, and
cover artwork through the `spotify` Supabase Edge Function. It includes loading,
error, empty, retry, pagination, and pull-to-refresh states (plus a Refresh button
for web). Paste a Spotify track link/URI/ID into search to load that song directly.
Stars save/remove `spotify_track_id` in the existing `public.favourites` table.
The Favourites view restores saved IDs after login and fetches their metadata in
pages of ten. Unavailable metadata does not delete a favourite or prevent removal.
Email and Google login, protected routing, and theme colours remain unchanged.

### Architecture and secrets

`App (Supabase user session) -> spotify Edge Function -> Spotify Web API`

The function validates the caller with Supabase Auth before making Spotify calls.
It uses Client Credentials, keeps the Spotify Client ID, Client Secret, and access
token on the server, caches the token until shortly before expiry, and retries an
expired Spotify token once. It returns only track metadata. There is no Spotify
login, redirect callback, playback, or synchronization with Spotify Liked Songs.
Client Credentials only accesses public catalogue data.

Only your existing `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` belong in the mobile `.env.local`. Do not add
Spotify secrets or Supabase service-role credentials to any mobile environment
variable or source file. The server uses Supabase's built-in `SUPABASE_URL` and
`SUPABASE_ANON_KEY` to validate user sessions; it does not need a service-role key.

### Create and deploy in the Supabase Dashboard

1. Open the Supabase project matching `EXPO_PUBLIC_SUPABASE_URL` in your app.
2. Open **Edge Functions -> Secrets**. Confirm `SPOTIFY_CLIENT_ID` and
   `SPOTIFY_CLIENT_SECRET` exist. You already stored these; do not copy them into
   the app or paste them into chat. Optionally add `SPOTIFY_MARKET=BE` (the default)
   or another supported uppercase two-letter country code.
3. Open **Edge Functions**, choose **Deploy a new function**, then **Via Editor**.
4. Name the function exactly **spotify**. Replace the starter `index.ts` contents
   with all of `supabase/functions/spotify/index.ts` from this project. This file
   is self-contained and has no external package imports.
5. Deploy the function. Open its settings and turn **Verify JWT with legacy secret**
   off (sometimes labelled **Enforce JWT verification**), then save. The provided
   `supabase/config.toml` expresses this as `verify_jwt = false` for CLI deployment.
   This disables the legacy gateway check only: the function still requires a
   valid logged-in user's bearer token and verifies it against Supabase Auth.
   Do not remove that check from the function.
6. Confirm the endpoint is
   `https://YOUR_PROJECT_REF.supabase.co/functions/v1/spotify`.
   The app builds this URL through its existing Supabase client automatically.
7. In the Spotify Dashboard, confirm the app credentials belong to this Spotify
   app and that **Web API** is selected if the dashboard asks which API you use.
   This server-only Client Credentials flow does not use redirect URIs, mobile
   bundle IDs, OAuth scopes, or a Spotify user allowlist. Existing Google OAuth
   configuration is separate and must stay as it is. Spotify currently requires
   a Premium app owner for development-mode API access; check your app's status
   if Spotify returns 403. Quotas still apply.

### CLI deployment alternative

The function files already exist locally; do not run `functions new spotify`
(overwriting them is unnecessary). From the project directory, run:

```bash
npx supabase login
npx supabase functions deploy spotify --project-ref YOUR_PROJECT_REF --no-verify-jwt
```

Replace `YOUR_PROJECT_REF` with the project reference from Supabase project
settings (also the first part of your project URL). The CLI login opens your
browser; it does not require your Spotify secret. The command deploys the function
to that project and uses the secrets you already set there. Do not run a database
reset or a broad migration push just to deploy this function.

### Database prerequisite

Your existing `public.favourites` table must contain `spotify_track_id` and
`user_id default auth.uid()` with its user-only SELECT/INSERT/DELETE RLS policies.
If the table is not created yet, apply
`supabase/migrations/202611230001_create_favourites.sql` in the SQL Editor once.
That is a fresh-table migration: do not rerun it over an existing favourites table
or drop any saved data. If the old station-based draft was applied, migrate that
schema separately rather than treating station IDs as Spotify track IDs.

### Test the deployed function and app

1. Run `npx expo start`, open the app, and sign in with your existing email or
   Google account. The initial discovery request fetches songs for the current
   year in the configured market. You can also search for `Daft Punk`.
2. Confirm song names, artists, and cover artwork appear. Tap **Open in Spotify**
   to verify a song, and search for another artist. Try a nonsense query to test
   the empty-results state. Use **More songs** and **Previous songs** for paging.
3. Tap a star, open **Favourites**, restart the app, and confirm the saved song
   returns. Remove it and restart again. Sign in with a second account and verify
   the first account's favourites are not shown.
4. Pull down the song list to refresh (or use **Refresh** on web). Turn off the
   connection, refresh, and verify an error appears. Reconnect and press retry.
5. In Supabase, open **Edge Functions -> spotify -> Invocations/Logs** to inspect
   response statuses. The function intentionally does not log credentials or
   return raw upstream error details.
6. Optional direct test: in the function's **Test** panel choose POST, set
   `Content-Type: application/json`, and set `Authorization: Bearer <USER_ACCESS_TOKEN>`
   to a current Supabase access token belonging to a logged-in test user. Keep
   this token private. Use the JSON body below. A project API key or service-role
   key is not a user session and is not a substitute for this token. Testing via
   the app is easier because it attaches the user token automatically.

```json
{ "action": "search", "query": "Daft Punk", "offset": 0 }
```

Expect HTTP 200 with `tracks` (each has `id`, `name`, `artists`, `album`, `artwork`,
and `url`) and `hasMore`. To test track lookup, send:

```json
{ "action": "tracks", "ids": ["11dFghVXANMlKmJXsNCbNl"] }
```

Without a valid user's Authorization header, expect HTTP 401 and no Spotify call.
A deleted/unavailable track can return an empty list; its saved database ID remains.

### Troubleshooting

- **401:** sign in again; check the function's legacy JWT verification setting.
- **403 from Spotify:** verify your Spotify app status, Premium developer account,
  and current endpoint eligibility. Do not change Google authentication.
- **429:** wait the number of seconds in the error before retrying. The function
  observes Spotify's Retry-After header and a per-instance cooldown. This is not
  a distributed per-user rate limiter; add one before opening unrestricted public
  sign-ups at production scale.
- **503:** inspect the response body before attributing the failure to Spotify.
  This handler can return 503 for unavailable Spotify credentials, missing server
  authentication configuration, an Auth service failure, or invalid SPOTIFY_MARKET.
  Temporary POST diagnostics in `supabase/functions/spotify/index.ts` log only
  `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` presence booleans, before Auth
  validation. In Edge Functions -> spotify -> Logs, search `SPOTIFY_CLIENT_ID`.
  A false value means the deployed runtime cannot read that exact environment
  variable; it does not establish that a credential itself is invalid. Compare
  stored secret names with runtime availability without printing secret values.
  A platform BOOT_ERROR means the handler did not start and requires inspecting
  startup logs instead. Remove the temporary diagnostic block after resolution
  and redeploy the function.
- **502 / authorization failed:** check or rotate invalid Spotify credentials in
  Supabase Secrets. Never move them to the app to troubleshoot.
- **Cannot reach music service:** verify deployment name `spotify`, internet
  access, the project URL, and the function invocation logs.
- **Favourites fail but search works:** inspect table columns, RLS, and grants;
  Spotify does not write favourites. The app writes them using the user's session.

### Local checks

```bash
npx expo lint
npx tsc --noEmit
node --test tests/spotify-function.test.cjs
```

The Edge Function runs in Deno, separately from Expo's TypeScript compilation.
With Deno installed, also run:

```bash
deno check --config supabase/functions/spotify/deno.json supabase/functions/spotify/index.ts
```

The automated function tests mock Supabase Auth and Spotify HTTP responses; they
cover authentication, input bounds, token reuse/renewal, secret non-disclosure,
rate limits, unavailable tracks, relinking, and upstream errors. They do not prove
that the remote deployment, live credentials, RLS, or a phone's UI are configured.

References: [Spotify Client Credentials](https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow),
[Spotify search](https://developer.spotify.com/documentation/web-api/reference/search),
[Spotify quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes),
[Supabase Dashboard deployment](https://supabase.com/docs/guides/functions/quickstart-dashboard),
[Supabase CLI deployment](https://supabase.com/docs/guides/functions/deploy).
