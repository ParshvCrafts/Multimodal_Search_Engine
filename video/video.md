# Launch film: "The whole store moves" (2026-12-25)

LinkedIn launch, 4:5 and 16:9, 59 s, 60 fps, cut to a 130 BPM runway track. Works muted.
Viewer: people on LinkedIn who have never heard of Interlace.

**Claim:** say it, misspell it, say it in French or show a photo, and the right clothes step forward.

**Idea:** a wall of real product photos fills the frame. Every search physically moves it: the words
live in the gap the wall opens, the results come out from behind it. At the end the camera steps back
and 5,041 of those photos turn out to be one picture, which breaks up and re-forms as the logo.

**Look:** the site's "studio, dyed by search": studio grey, ink, Archivo, and a full field of the color
the engine read. Concepts not chosen: a runway show of single garments; a photo booth of one jumper.

## Claims inventory
| On screen | Source |
|---|---|
| 29,971 products | rows in the search catalog (README, docs/FEATURES.md) |
| All searches and all results | real API responses captured 2026-12-25, `film/data/demos.json`; the first six results, in rank order (the carousel shows them in a ring) |
| "Read as pink blazer"; red, dresses; knitwear from your photo | same responses: the text and filters the engine read |
| "Same dresses." | `robe rouge`, `vestido rojo` and `kleid rot` return the same six products (demos.json) |
| Photo + "in green / blue / pink" | uploaded photo: SKU 115694624, a cream jumper |
| 5,041 products. One picture. | 71 x 71 cells, each a different product (`film/mosaic.py`, `film/wall.json`); photos are cropped and placed, never recolored. The picture is the third "in pink" result |
| Logo made of photos | 640 of the same 5,041 products |
| Search box and tags | recreated large from `frontend/src/components/search/` |

Not claimed: that product photos are indexed (both indexes are built from text), any speed or accuracy
number, any link with ASOS. The bag and heart buttons do nothing on the site, so they are not shown.

## Shot list (b = beat, 0.46 s)
| b | Shot | How the store moves | Words |
|---|---|---|---|
| 0-8 | The wall | camera swings in over it; it splits, bites shut, splits again | 29,971 products. / You want one. |
| 8-16 | First search | the gap holds the search box | Say it. `crimson evening gown` |
| 16-24 | **Drop.** Red floods out of the button | the crowd rushes past the lens; one gown, then six | |
| 24-38 | Typo | rows close like rails, then rush out; blazers swing in on hangers | Misspell it. `pinc blazr`, Read as pink blazer |
| 38-56 | Languages | columns drop in, every photo turns over; a carousel spins once per language | Say it in French. `robe rouge` `vestido rojo` `kleid rot` Same dresses. |
| 56-66 | Photo | the wall turns back; the camera dives into one photo | Show it. / Change it. `in green` |
| 66-80 | Colors | results are dealt from the photo, then turn over for each color | `in blue` `in pink` |
| 80-88 | Hush | six results close ranks, the wall packs in around them | Now step back. |
| 88-101 | **Second drop.** Pull back | 5,041 photos become one picture | 5,041 products. One picture. |
| 101-128 | End | the picture bursts, 640 photos land as the logo; text still for 10 s; the name also sits under every set of results | Interlace, Find clothes with words, a photo, or both. Try it live, URL |

## Sound
`cat-walk.mp3` (Mixkit). Bass entry on b16; the track's own breakdown starts at b80, where the single
splice sits; its second drop lands on b88. Bass steps aside while a search is typed. Effects are
synthesized in `film/sound.py` and tuned to E minor. -16 LUFS.

## Rebuild
From `video/film/` (needs `asos_clean.csv` and installed Chrome; photos and music are not in git):
```
npm install
py -3.11 pick_wall.py && py -3.11 fetch_heroes.py
py -3.11 mosaic.py 115886857 && py -3.11 mosaic.py logo && py -3.11 atlas.py
py -3.11 sound.py <cat-walk.mp3>
node export-timeline.mjs            # reading-time gate
node sheet.mjs Film45 out/s.jpg 6 0.3 2.5 14 22 52 99 110     # look before rendering
bash render.sh 45 && bash render.sh 169                       # about 8 minutes each
```
