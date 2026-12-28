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
Reservations happen before inference. Failed calls and attempts blocked
by a later cap can consume an earlier reservation.
