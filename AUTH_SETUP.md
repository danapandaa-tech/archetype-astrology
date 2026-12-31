# Live readings

Create a Google Web OAuth client. Register the exact redirect URI
`https://archetype.indigos.uk/api/astrologer`. Only the OpenID subject is requested.
Set server variables GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and AUTH_ORIGIN
(`https://archetype.indigos.uk`, no trailing slash). For a preview use its own
origin and register its callback separately. Retain DATABASE_URL and ADAPTION_API_KEY.
The Neon role needs permission to create aa_sessions and ai_usage.

Demo mode stays local. Without OAuth settings, ordinary live access is closed.
Owner access still uses the existing owner code. Google sessions expire after
seven days. Sign-out invalidates the session but leaves local browser data.
Expired rows are removed at the next successful login.

Test with a fresh browser. Check the sign-in return from Dreams, then switch
to Live. Use chat and dreams three times in total. Check the fourth call is
capped and sign-out blocks live access. Three daily reservations apply to
each account and each detected network. Shared networks share that cap.
The public pool is 50 per UTC day. The separate owner allowance is 30.
The database needs PL/pgSQL and permission to install aa_reserve_v1 once in
the application schema. The function runs with the caller's permissions.
Verify the schema belongs to Archetype and is not writable by untrusted roles.
Refusals roll back all three counters. A request admitted before a provider
failure still counts as an attempt. There is no payment or subscription flow.

## Local verification before launch

Use a separate worktree for PR #12 and merge current main locally to include
the streaming fixes from PR #13. Do not overwrite a checkout or push the merge.
Use the frozen Bun lockfile, run the tests, TypeScript and a Vercel preset build.
Only use an isolated test database and a registered HTTPS callback for OAuth.
Never copy production secrets into committed files or point a local test at
production storage. With no test settings, report the live checks as blocked.

- Signed out, verify the chart and demo work and both live routes return 401
  without spending a reading. Check the mobile homepage and unknown birth time.
- Sign in from Dreams. Verify the return page and that Demo stays selected.
  Opt in to Live. Across both tools, verify three attempts and a fourth 429
  with Retry-After. Confirm the notice distinguishes any demo fallback.
- Verify signing out in another tab disables Live on focus. Check that an
  expired session is refused. Sign-out leaves device-local content in place.
- Confirm the served stack, typed streaming output and chart facts before
  release. Report any unexpected model, provider failure or missing settings.
  Do not change models, create credentials, merge or deploy.
