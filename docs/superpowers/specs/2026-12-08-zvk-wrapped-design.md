# ZVK-Wrapped — ontwerp

## Waarom
Het eerste halfjaar van de ZVK-app (eerste account: juni 2026) vieren met een
verhaal zoals op Instagram, met leuke cijfers over de club en over jezelf. Op
het einde vragen we feedback, zodat Jetze weet wat leden leuk vinden en missen.
Eerst op branch `wrapped` om te testen; daarna mag iedereen het bekijken.

## Doelen
- Openen als Instagram-verhaal: voortgangsbalkjes bovenaan, tik rechts = verder,
  links = terug, vinger houden = pauze, sluiten met kruisje.
- Mix van clubcijfers en persoonlijke cijfers ("jij").
- Veel beweging: invliegende woorden, optellende getallen, kleurrijke achtergronden.
- Feedback verzamelen, te bekijken in Beheer onder "Wrapped-feedback".

## Niet-doelen
- Geen deelknop naar Instagram of afbeeldingen exporteren.
- Geen apart beheer van de inhoud: de cijfers komen automatisch uit de database.

## Slides (goedgekeurd)
1. Intro: "6 maanden ZVK-app", logo vliegt in.
2. Club in cijfers: app-bezoeken, drukste dag, meest gebruikte emoji.
3. Wedstrijden: goals, topschutter, MVP's / meeste MVP-stemmen.
4. Pronostiek: aantal voorspellingen, beste voorspeller, gekste voorspelling.
5. Jij: bezoeken, pronostiekpunten, opgaves, met je plaats in de club.
6. Een quote uit de Hall of Fame.
7. Feedback: 1–5 sterren, "wat vind je het leukst?" (onderdelen aantikken),
   "wat mis je nog?" (vrije tekst).

## Aanpakken
- **Gekozen: één databasefunctie `wrapped_cijfers()`** (security definer, enkel
  voor goedgekeurde leden) die alle totalen en de persoonlijke cijfers van de
  aanroeper als JSON teruggeeft. Leden mogen de ruwe tabellen van anderen niet
  lezen (RLS), en zo lekt er niets per persoon behalve namen van de toppers.
- Verworpen: alles in de browser berekenen. Werkt niet, want RLS verbergt
  andermans bezoeken, voorspellingen en opgaves.
- Verworpen: de scrollanimatie van `rewind-scroll` hergebruiken. Een verhaal
  werkt met tikken, niet met scrollen; enkel de stijl van de invliegende
  woorden nemen we over.

## Bouw (calls van Claude)
- Nieuwe tabel `wrapped_feedback` (user_id, sterren, favorieten text[],
  mist text, created_at), één antwoord per lid (upsert), lid schrijft/leest
  eigen, admin leest alles.
- Route `/app/wrapped` (PWA) en `/wrapped` (desktop), schermvullend zonder layout.
- Ingang: opvallende kaart op het startscherm (PWA en desktop).
- Beheeronderdeel `wrapped-feedback` onder Inzicht: gemiddelde sterren,
  favorieten geteld, lijst met antwoorden.
