# Design system: Studio, dyed by search

The look of the site since 2026-12-25 (decision D-29). Intent and rules only: exact values live in `frontend/src/app/globals.css`. The earlier black and gold spec is in [archive/DESIGN_SYSTEM_noir_2026-04.md](archive/DESIGN_SYSTEM_noir_2026-04.md).

## The idea
ASOS shoots clothes against a pale grey studio wall. The page is that wall (`--paper`, sampled from the photos' own backdrops), so the photos sit in it without boxes or borders. Everything else is ink. The only color on the page is **the dye**: the color family the engine understood from the search. Search "crimson evening gown" and the button, links and accents turn red. The color is information, never decoration.

## Rules
- **One dye at a time.** Set with `data-dye="<color family>"` on `<html>` (`lib/dye.ts dyePage`) or on one section. Never pick an accent by hand.
- Each dye has three tokens: `--dye` (fills), `--on-dye` (text on a fill), `--dye-text` (AA text on paper). The dark theme uses lifted tints of the same dyes, and a deep shade for the one full-width band.
- **Swatches** show a color family. On a product, show one only when the product's color is the family itself ("sage green" gets no emerald dot).
- **Type:** Archivo only. Headings use its wider cut (`font-stretch` 112-116%) with tight tracking; body text is 16 px or more, supporting text 15 px, notes 14 px. No text under 14 px.
- **Copy:** plain verbs, sentence case, American spelling, no em dashes. Say what the engine did, not how clever it is.
- **Example searches** come from `frontend/src/lib/showcase.json` only (D-30).
- **Nothing invented.** Product facts come from the catalog; a missing field hides its row. No match percentages: the score is a ranking value, not a probability.
- **Motion:** new results slide in from the right like garments on a rail, once. The dye fades. Nothing else moves by itself. Reduced motion turns all of it off.
- Pills for choices (`.chip`), one filled button per view (`.btn-dye`), 4 px photo corners, hairlines instead of cards.
- Touch targets are 44 px. Focus is always visible; the search field shows it on the whole field.

## Pages
- **Home:** the real search field, five example searches with saved real results, photo + words, typos and other languages, how it works.
- **Search:** field, what the engine understood, filters, results. The text query is in the URL; coming back from a product restores the results, including a photo search.
- **Product:** photos, facts, sizes, "View on ASOS", "Search with this photo", similar items. "Wear it with" appears only when there are at least three suggestions.
