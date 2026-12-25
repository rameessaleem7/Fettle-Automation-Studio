# Fettle workflow automation ad

A 35-second vertical video ad for Fettle Automation Studio.

**The finished film: [`final/fettle-workflow-automation-ad-35s-9x16.mp4`](final/fettle-workflow-automation-ad-35s-9x16.mp4)**
(1080 × 1920, 30 frames a second, with sound). A still for the cover image is in [`final/poster.jpg`](final/poster.jpg).
The film has music and no voice. A voice-over script timed to it is in [`docs/voiceover.md`](docs/voiceover.md).

The film is drawn by code, not by an AI video generator, so every word is spelled correctly and any detail can be changed
without making a new film from nothing.

## What comes from the Fettle brand

The logo is Fettle's permanent logo, from [`brand/`](../../brand/). The rest was read from the live site,
<https://fettle-noir.vercel.app/>, on 23 December 2026.

| Part | In the film |
|---|---|
| Logo | The full silver logo at the top right of every scene, as polished metal hanging on the office wall. The same window lights it, its shadow falls on the wall, and cards that fly past go in front of it. No box behind it |
| Colours | The site's warm light grey, near-black panels, gold `#C8962F`, and green for "done". The main ones are in `film/lib/theme.js` |
| Type | Geist, with Geist Mono for the small capital labels. One key word in each headline has the site's gold fade |
| Button | "Book a 30-minute Hourback call", with the site's round arrow badge |
| Line under the button | `@fettle_automation`, Fettle's Instagram handle (from Fettle's brand rules, not the site) |

The headlines and supporting text are word for word from the brief, and the scenes and timings follow it too. Three things
differ:

- The brief's navy, orange and teal became Fettle's near-black, gold and green.
- The brief's button said "Book a free workflow audit". [`docs/services.md`](../../docs/services.md) makes the audit a paid
  service and the Hourback call the free first step, so the button offers the call.
- The brief asked for a web address at the end. The film shows the Instagram handle, so the booking link needs to be in
  the Instagram profile.

## Change the logo, button or the line under it

| What | Where |
|---|---|
| Logo | `python tools/logo_maps.py ../../brand/logo/fettle-logo-transparent.png film/assets 2.2` turns the artwork into the two pictures the film uses. Its place, size and glints are in `sign()` in `film/overlay.js`, its finish in `film/logo.js` |
| Line under the button (a handle or a web address) | `url` in `film.json` |
| Button text | `cta` in `film.json` |
| Headlines and supporting text | The `COPY` list at the top of `film/overlay.js`. Stars mark the gold word: `DATA *MANUALLY*` |
| Colours | Mostly `film/lib/theme.js`. A few greys are in `film/lib/ui.js` (both need a full build), and the button's gold is in `film/overlay.js` |
| When things happen | `cues.json`. Picture and sound both read it, so they stay in step |

Then build it again:

```bash
./make.sh
```

If the 3-D frames from an earlier build are still in `out/beauty`, words, logo and button take about 10 minutes:

```bash
./make.sh words
```

## What you need to build it

- Node 22 or later, Python 3.10 or later, and ffmpeg. The scripts in `tools/` also need `pip install pillow opencv-python`.
- One-off set-up:

```bash
npm install && npx playwright install chromium && pip install numpy scipy
```

No graphics card is needed. A full build took about an hour on four processor cores, and needs about 3 GB of disk space.

To look at single frames while working, give the times in seconds. They are saved in `out/stills`:

```bash
npm run stills -- 2.75,16.3,34.4
```

## How it is put together

| Part | File | What it does |
|---|---|---|
| Office | `blender/office.py`, `tools/light_maps.py` | Builds the room and works out its light once: soft room light and sunlight, saved separately. Results are in `film/assets/office`. Only needed if you change the room (`pip install bpy`, plus the Inter font for the laptop keys, or set `OFFICE_FONT` to another font file) |
| Light | `film/lib/light.js` | Adds the two kinds of light together, moves the leaf shadows across the sun, and decides what the glass, brass and silver reflect |
| Picture | `film/film.js`, `film/lib/` | Moves the camera, cards and lines through that room |
| Words and logo | `film/overlay.js`, `film/logo.js` | Headlines, silver logo and button, drawn as a separate layer |
| Sound | `audio/score.py` | Creates the music and the interface sounds |
| Timing | `cues.json` | The moment each thing happens |

The shot list is in [`docs/shotlist.md`](docs/shotlist.md) and the review notes are in [`docs/critique.md`](docs/critique.md).

## Rights and honesty

- **The person is not real.** Both pictures were made with Google's Gemini image model. `tools/clean_wall.py` then took the panel lines and marks off the wall behind him. The person was not changed.
- **All names, emails, phone numbers and invoices on screen are made up.** Emails use `example.com`.
- **The film claims no results, savings or statistics.**
- **The dashboards and app cards are illustrations.** They show the kind of work an automation does, not a Fettle product.
- **The music and sounds were created for this film.** No samples or loops were used, so there is nothing to license.
- Fonts (Geist and Geist Mono), icons (Lucide, plus the lightning bolt from Fettle's site) and one helper file (`film/lib/motion.js`) are free to use. Their licences are in [`licences/`](licences/).
