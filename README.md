# Prova weds Anan

## Chalano (Node.js 18+ lagbe)
    npm install
    npm run build
    npm start          # http://localhost:5000
Edit korar somoy: `npm run dev` (http://localhost:5173)

## RSVP Excel (sohoj bhabe)
- Guest ra RSVP dile sob automatic `server/data/rsvp.xlsx` e save hoy (Excel e khulte pare).
- Online theke nambate: browser e `apnar-site.com/admin` e jan, password din (default: `prova-anan-2027`), `Download Excel` chapun.
- Password bodlate: `server/index.js` er `KEY` line e bodlan, othoba host e `ADMIN_KEY` set korun.
- Excel file PC te khola thakle notun RSVP Excel e dhukbe na, kintu data `rsvp.json` e safe thake; Excel bondho kore `/admin` theke abar download korle sob pabe.

## Bodlano
- Lekha, date, venue: `client/src/config.js`
- Chobi: `client/public/pictures/`
- Gaan: `client/src/main.jsx` er `YT_ID` (YouTube video id). Seal e tap korle bajbe.

## Online host
Render / Railway / VPS: build `npm install && npm run build`, start `npm start`, ADMIN_KEY set korun.
Netlify ba GitHub Pages e backend cholbe na. Host er disk temporary hole redeploy te data muche jay,
tai persistent disk nin othoba majhe majhe Excel download kore rakhun.

## Vercel + Google Sheet (recommended)
1. Google Sheet banan > Extensions > Apps Script > `google-apps-script.js` er sob code paste > Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone) > URL copy.
2. GitHub e project upload > vercel.com > Add New Project > repo import.
3. Vercel > Settings > Environment Variables: `SHEET_URL` = oi URL > Redeploy.
RSVP gulo Google Sheet e jomabe. (`server/` folder Vercel e lage na, shudhu local/Render er jonno.)
