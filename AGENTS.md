<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All user data (charts, journal, dreams, quiz results, chat threads, profile) lives in browser localStorage via `src/lib/store.ts` `useLocal` hooks — the user chose browser-only storage, no accounts.
- Astronomy is computed client-side in `src/lib/astro.ts` with astronomy-engine; Chiron is interpolated from an embedded JPL Horizons table (`src/lib/chiron-ephemeris.ts`, 1900–2100), Keplerian fallback outside it. House system is user-selectable (Placidus default, Equal fallback near poles).
- AI calls go through the server route `src/routes/api/astrologer.ts` (streams plain-text deltas); prompts stay server-side, client sends chart context.
- Placements always come from `src/lib/astro.ts`, never the model. `src/lib/typed-birth-date.ts` finds birth dates, times and places typed in the chat and adds the calculated chart to the context, or only what the date establishes when the time or place is missing. `src/lib/sky-calendar.ts` adds the Moon's signs, void of course periods and planet changes for the next 30 days. Both are added on the server by `src/lib/chat-facts.server.ts`, for live Astrologer readings only. With `timeUnknown`, charts have no Ascendant, Midheaven, houses or Moon aspects; show positions with `placementLabel`.
- Astrologer threads each have a URL `/astrologer/$threadId`; thread state is derived from the route param.
- AI defaults to local keyword-matched demo streaming; live is a session-scoped opt-in, offered only when the server has `ADAPTION_API_KEY` and a database URL (`GET /api/astrologer`).
- The owner replaced Lovable's AI gateway with astro-seer on Adaption for the Astrologer and Dreams, an exception to the gateway rule above. `@lovable.dev/ai-gateway` stays installed only because Lovable's generated type files import it.
- Every live call must first reserve a reading through `src/lib/demo-limits.server.ts` (Postgres `ai_usage`, 3 a day per visitor, 50 a day overall; a request with the right `OWNER_ACCESS_CODE` (or `OWNER_ACCESS_KEY`) gets its own 30 a day instead). It fails closed: no stored count, no model call. Never store or log a raw IP.
- The shared AI-mode provider spans Astrologer and Dreams; local relationship readings use only validated placement lines from calculated context, never invented placements.
- Dream readings retrieve all whole-phrase symbol matches from an authored library, with named traditional sources, separate modern lenses and saved lens provenance; this enables cost-free comparisons without pretending to perform live research.
- Live inference sits in `src/lib/astrologer.server.ts` behind one function, dynamically imported by the route, keeping model replacement server-only.
- Local Trutine comparisons rank earlier and later candidates independently by angular mismatch, using proximity only for ties; this preserves both directions without claiming a verified birth time.
- Rectification shows two labelled methods (prenatal syzygy = Trutine of Hermes, prenatal epoch) side by side; the names match the math the user verified.

- Candidate previews are chart-page-only state; every Apply (chart page, preview, `/rectified`) goes through `src/lib/use-apply-time.ts`, and comparisons stay mounted per chart ID so saving redraws the wheel without discarding the search.
- Rectified history stores immutable selected-time snapshots and both methods' factors in localStorage; deletion never changes the active natal chart, and older applied times have no reconstructible provenance.
- Archetype names come only from `src/lib/archetypes.ts`: the canonical twelve, one per sign. Quiz results saved under older names are translated on read.
- `/rectified` runs the search for the active chart, or for a labelled read-only example when no chart is saved. Fit labels grade the angular error only; never call a result a true or confirmed birth time.
- The Astrologer demo allowance is shared across threads in localStorage and resets by local calendar day; it is a presentation limit for demo replies, separate from the server-side live caps, and not founder-code validation.
