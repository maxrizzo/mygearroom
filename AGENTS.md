<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Account display names and private avatar paths live in owner-scoped `public.profiles`, read through `useProfile()`; photos use the existing owner-protected bucket and signed URLs. Why: profile identity stays private and updates consistently across navigation and settings.
- All app pages live under `src/routes/_authenticated/` (client-only, `ssr: false`); data is read with react-query hooks in `src/lib/data.ts`. Why: single-user private app, session lives in localStorage.
- Reads go through `cached()` and packing-list writes through `updateRow()` in `src/lib/offline.ts`. Why: the active trip must keep working offline and sync later.
- Clothing suggestions are a pure function in `src/lib/suggest.ts` (tested); merging into packing lists never overwrites confirmed or dismissed rows. Why: refreshes must respect user choices.
- Itinerary and weather are stored as JSON on the `trips` row. Why: user requirement.
- AI calls (gear photo recognition, calendar trip import) run in server functions via `aiJson()` in `src/lib/ai.server.ts` (streamed, strict JSON schema). Why: keeps the key server-side and one place for error handling.
- Calendar-imported trips carry `calendar_event_id` (dedupe) and `needs_review` until the user confirms. Why: AI picks must be checked by the user.
