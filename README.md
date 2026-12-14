<div align="center">

# Aina weds Anan

**An animated wedding invitation website with a live countdown, an illustrated love story and an RSVP form that saves straight to Excel or Google Sheets.**

React · Vite · Express · Google Sheets · Vercel

</div>

---

## Highlights

- **Opening doors:** guests tap a wax-style monogram seal, confetti bursts out and two ornate doors swing open.
- **Animated couple illustration:** the groom and bride walk in, he kneels with a bouquet, she blushes and smiles. The scene plays when it scrolls into view and loops with a pause between runs.
- **Live countdown** to the ceremony, plus a formal invitation header with Bismillah and parents' names.
- **Our Story timeline** with flip cards, school and college milestones and a "Send your dua" petal animation.
- **Venue and schedule** with Google Maps links, directions, a copy-address button and a dress-code notice.
- **Photo gallery** with a keyboard-friendly lightbox, and a downloadable invitation card.
- **RSVP form** with validation. Replies are stored in an Excel file, or in a Google Sheet when deployed on Vercel.
- **Background music** that starts on the first tap, with a play/pause button.
- Fully responsive, respects `prefers-reduced-motion`, and uses semantic, accessible markup.

## Tech stack

| Layer | Tools |
| --- | --- |
| Front end | React 18, Vite 6, plain CSS |
| Back end (self-hosted) | Node.js 18+, Express, ExcelJS |
| Back end (Vercel) | Serverless function in `api/`, Google Apps Script |
| Hosting | Vercel (recommended), or any Node host such as Render, Railway or a VPS |

## Project structure

```
.
├── client/                  React front end (Vite)
│   ├── public/
│   │   ├── music.mp3        Background music
│   │   └── pictures/        Photos, story images and couple sprites
│   └── src/
│       ├── main.jsx         All components and animations
│       ├── style.css        All styles
│       ├── config.js        Names, date, venue, schedule and text
│       └── icons.js         Inline SVG icons for the schedule cards
├── server/index.js          Express server: RSVP API, Excel export, /admin page
├── api/rsvp.js              Vercel serverless RSVP endpoint (writes to Google Sheets)
├── google-apps-script.js    Script that receives RSVPs inside a Google Sheet
├── vercel.json              Vercel build settings
└── package.json
```

## Getting started

You need **Node.js 18 or newer**.

```bash
npm install
npm run build
npm start          # http://localhost:8000
```

For development with hot reload:

```bash
npm run dev        # site on http://localhost:5173, API on http://localhost:8000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the API server and the Vite dev server together |
| `npm run build` | Builds the front end into `client/dist` |
| `npm start` | Serves the built site and the API from one Node process |

## Customising the invitation

| What to change | Where |
| --- | --- |
| Names, parents, date, venue, address, schedule, closing note | `client/src/config.js` |
| Photos and illustrations | `client/public/pictures/` (keep the same file names, or update `main.jsx`) |
| Background music | Replace `client/public/music.mp3` |
| Animation timing of the couple scene | `T1`, `T1B`, `T2` and `LOOP_GAP` at the top of the couple illustration section in `client/src/main.jsx` |
| Bride size relative to the groom | `BRIDE` in `client/src/main.jsx` |
| Colours, fonts and spacing | `client/src/style.css` |

> **Music and copyright:** use a track you have the right to publish, or a royalty-free one. The bundled `music.mp3` is only a placeholder for the original build.

## Collecting RSVPs

There are two ways to store replies. Pick the one that matches where you host.

### Option A: Vercel and Google Sheets (recommended)

1. Create a Google Sheet, open **Extensions > Apps Script** and paste the contents of `google-apps-script.js`.
2. Click **Deploy > New deployment > Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**, then copy the web app URL.
3. Push this project to GitHub, then on [vercel.com](https://vercel.com) choose **Add New Project** and import the repository.
4. In **Settings > Environment Variables**, add `SHEET_URL` with the web app URL, then redeploy.

Every RSVP now appears as a new row in your sheet, together with a **Summary** tab that counts replies and total guests. The `server/` folder is not used on Vercel.

### Option B: Self-hosted Node server with Excel

Replies are saved to `server/data/rsvp.xlsx` (and mirrored to `rsvp.json`, which is the source of truth).

- To download the list online, open `https://your-site.com/admin`, enter the admin password and click **Download Excel**.
- Set the password with the `ADMIN_KEY` environment variable. The fallback value in `server/index.js` is only meant for local testing, so always set your own on a live server.
- If the Excel file is open on your PC, new replies are not written to it, but they are still saved in `rsvp.json`. Close Excel and download again from `/admin` to get everything.
- Many hosts wipe local disk on redeploy. Use a persistent disk, or download the Excel file regularly.

Suitable hosts: Render, Railway or any VPS. Use `npm install && npm run build` as the build command, `npm start` as the start command, and set `ADMIN_KEY`. Static-only hosts such as Netlify or GitHub Pages cannot run the RSVP API.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `SHEET_URL` | Vercel function | Google Apps Script web app URL |
| `ADMIN_KEY` | Node server | Password for the `/admin` Excel download |
| `PORT` | Node server | Port to listen on (default `8000`) |

## Browser notes

- Audio can only start after a user gesture, which is why music begins when the guest taps the seal.
- Music plays from an mp3 so it also works inside in-app browsers such as Instagram and WhatsApp, where embedded YouTube players are often blocked. A hidden YouTube player is kept only as a fallback.

## License

Personal project, shared for reference. Replace the photos, names and music before reusing it for your own event.
