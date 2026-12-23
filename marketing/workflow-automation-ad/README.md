# Workflow automation ad

A 35-second vertical video ad for workflow automation services.

**The finished film: [`final/workflow-automation-ad-35s-9x16.mp4`](final/workflow-automation-ad-35s-9x16.mp4)**
(1080 × 1920, 30 frames a second, with sound). A still for the cover image is in [`final/poster.jpg`](final/poster.jpg).

The film is drawn by code, not by an AI video generator, so every word is spelled correctly and any detail can be changed
without making a new film from nothing.

## Change the logo, web address or button

| What | Where |
|---|---|
| Logo | Replace `film/assets/logo.svg` (keep the file name), or point `logo` in `film.json` at another SVG or PNG |
| Company name under the logo | `wordmark` in `film.json` |
| Web address under the button | `url` in `film.json` |
| Button text | `cta` in `film.json` |
| Headlines and supporting text | The `COPY` list at the top of `film/overlay.js` |
| When things happen | `cues.json`. Picture and sound both read it, so they stay in step |

Then build it again:

```bash
./make.sh
```

If the 3-D frames from an earlier build are still in `out/beauty`, words, logo and button take about seven minutes:

```bash
./make.sh words
```

## What you need to build it

- Node 22 or later, Python 3.10 or later, and ffmpeg.
- One-off set-up:

```bash
npm install && npx playwright install chromium && pip install numpy scipy
```

No graphics card is needed. A full build took about 40 minutes on four processor cores, and needs about 3 GB of disk space.

To look at single frames while working, give the times in seconds. They are saved in `out/stills`:

```bash
npm run stills -- 2.75,16.3,34.4
```

## How it is put together

| Part | File | What it does |
|---|---|---|
| Office | `blender/office.py` | Builds the room and works out the light once. Results are in `film/assets/office`. Only needed if you change the room (`pip install bpy`) |
| Picture | `film/film.js`, `film/lib/` | Moves the camera, cards and lines through that room |
| Words | `film/overlay.js` | Headlines, logo and button, drawn on top as a separate layer |
| Sound | `audio/score.py` | Creates the music and the interface sounds |
| Timing | `cues.json` | The moment each thing happens |

The shot list is in [`docs/shotlist.md`](docs/shotlist.md) and the review notes are in [`docs/critique.md`](docs/critique.md).

## Rights and honesty

- **The person is not real.** Both pictures were made with Google's Gemini image model.
- **All names, emails, phone numbers and invoices on screen are made up.** Emails use `example.com`.
- **The film claims no results, savings or statistics.**
- **The logo is a tracing** of the symbol in the reference video. Swap in the original artwork when you have it.
- **The music and sounds were created for this film.** No samples or loops were used, so there is nothing to license.
- Fonts (Inter), icons (Lucide) and one helper file (`film/lib/motion.js`) are free to use. Their licences are in [`licences/`](licences/).
