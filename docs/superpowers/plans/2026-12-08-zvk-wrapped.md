# ZVK-Wrapped Implementation Plan

> Uitgevoerd in dezelfde sessie (native); Jetze zei "begin maar".

**Goal:** Instagram-achtig verhaal met clubcijfers, persoonlijke cijfers en een feedbackslide.
**Architecture:** Eén security-definer RPC `wrapped_cijfers()` levert alle cijfers als JSON; een schermvullende React-speler toont de slides; feedback gaat naar tabel `wrapped_feedback`, admin leest die in een beheertab.
**Tech Stack:** React 19, react-router v7, Supabase (Postgres, RLS), CSS in `src/ui/ui.css` (`.z-wr-*`).
**Spec:** `docs/superpowers/specs/2026-12-08-zvk-wrapped-design.md`

## Global Constraints
- Alle tekst in het Nederlands (Vlaams), toon van de club.
- Enkel goedgekeurde leden (`is_approved()`) krijgen cijfers.
- Werkt op PWA (iPhone, safe areas) en desktop (gecentreerd 9:16-kader).

## Review Focus
- Lid zonder spelersfiche of zonder enige activiteit: persoonlijke slide toont vriendelijke tekst, geen NaN/0-delingen.
- Lege tabellen (geen goals, geen quotes, geen reacties): slide valt weg of toont tekst, speler crasht niet.
- Feedback twee keer verzenden: overschrijft het eigen antwoord (upsert), geen dubbele rijen.
- Lange namen/quotes: tekst past binnen het scherm van een kleine iPhone (375×667).
- `prefers-reduced-motion`: geen bewegende animaties, wel alles leesbaar.

---

### Task 1: Database
**Files:** Create `supabase/migrations/wrapped.sql` (toegepast via MCP).
- Tabel `wrapped_feedback(user_id uuid pk → profiles, sterren smallint 1–5, favorieten text[], mist text, created_at, updated_at)`; RLS: lid insert/update/select eigen rij, admin select alles.
- Functie `wrapped_cijfers() returns jsonb` security definer, `search_path = public`; weigert als niet `is_approved()`. Sleutels: `start`, `leden`, `bezoeken`, `drukste_dag {dag, n}`, `emoji {emoji, n}`, `reacties`, `goals`, `zvk_matchen`, `topschutter {naam, foto, n}`, `mvp_koning {naam, foto, n}`, `voorspellingen`, `beste_voorspeller {naam, punten}`, `gekste {naam, home, away, tegen}`, `quote {tekst, auteur}`, `ik {naam, bezoeken, rang_bezoeken, voorspellingen, punten, rang_punten, opgaves, mee, goals, mvp_stemmen}`.
- Verify: `select wrapped_cijfers()` als admin-gebruiker via `set local request.jwt.claims`.

### Task 2: Verhaalspeler
**Files:** Create `src/components/wrapped/Wrapped.jsx`, `src/components/wrapped/slides.jsx`, `src/hooks/useWrapped.js`; styles `.z-wr-*` in `src/ui/ui.css`.
- `useWrapped()` → `{ cijfers, fout }` via `supabase.rpc('wrapped_cijfers')`.
- `Wrapped({ onSluit })`: balkjes, tikzones links/rechts, ingedrukt houden = pauze, 7 s per slide (feedbackslide zonder timer), Escape/pijltjes op desktop.
- `slidesVoor(cijfers)` → array van `{ id, kleur, duur, inhoud }`, slides zonder gegevens vallen weg.
- `Teller({ tot })`: getal telt op bij het tonen.

### Task 3: Feedback
**Files:** Create `src/components/wrapped/FeedbackSlide.jsx`, `src/pages/admin/tabs/TabWrappedFeedback.jsx`; modify `onderdelenLijst.js`, `onderdelen.jsx`.
- Upsert op `wrapped_feedback` met `onConflict: 'user_id'`; bestaand antwoord vooraf invullen.
- Beheertab: gemiddelde sterren, favorieten geteld, lijst met antwoorden.

### Task 4: Ingang en routes
**Files:** Create `src/components/WrappedKaart.jsx`, `src/pages/WrappedPagina.jsx`; modify `src/App.jsx`, startschermen (PWA en desktop).
- Routes `/app/wrapped` (ProtectedRoute, zonder PWALayout) en `/wrapped`.

### Task 5: Controleren
- Mock-preview op 375×667 en desktop, alle slides doorklikken, feedback verzenden, lint + build, commit op `wrapped`.
