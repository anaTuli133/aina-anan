import express from 'express';
import ExcelJS from 'exceljs';
import fs from 'fs/promises';
import {existsSync} from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, 'data');
const jsonFile = path.join(dataDir, 'rsvp.json'); // source of truth
const xlsxFile = path.join(dataDir, 'rsvp.xlsx'); // Excel copy, rewritten after every RSVP

// Password for downloading the guest list at /admin.
// Set the ADMIN_KEY environment variable in production; the fallback below is for local use only.
const KEY = process.env.ADMIN_KEY || 'aina-anan-2027';
const PORT = process.env.PORT || 8000;

const app = express();
app.use(express.json({limit: '10kb'}));

const load = async () => existsSync(jsonFile) ? JSON.parse(await fs.readFile(jsonFile, 'utf8')) : [];

function workbook(rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('RSVP', {views: [{state: 'frozen', ySplit: 1}]});
  ws.columns = [['Date & Time','time',22],['Full Name','name',28],['Phone / Email','contact',26],['Side','side',22],['Attending','attending',12],['Guests','guests',10],['Wishes','note',60],['Kobul guess','guess',14],['Excited for','looking',34]]
    .map(([header, key, width]) => ({header, key, width}));
  ws.addRows(rows);
  ws.getRow(1).font = {bold: true, color: {argb: 'FFFFFFFF'}};
  ws.getRow(1).fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF8A4A60'}};
  const yes = rows.filter(r => r.attending === 'Yes');
  const s = wb.addWorksheet('Summary');
  s.columns = [{width: 28}, {width: 12}];
  s.addRows([['Total replies', rows.length], ['Attending (replies)', yes.length], ['Total guests', yes.reduce((a, r) => a + (r.guests === '5+' ? 5 : Number(r.guests)), 0)]]);
  return wb;
}

let queue = Promise.resolve(); // serialises writes so concurrent RSVPs cannot overwrite each other
app.post('/api/rsvp', (req, res) => {
  const b = req.body || {};
  const text = (v, n) => String(v ?? '').trim().slice(0, n);
  const row = {
    time: new Date().toLocaleString('en-GB', {timeZone: 'Asia/Dhaka'}),
    name: text(b.name, 80), contact: text(b.contact, 80), side: text(b.side, 40),
    attending: b.attending === 'Yes' ? 'Yes' : 'No',
    guests: ['1','2','3','4','5+'].includes(b.guests) ? b.guests : '1',
    note: text(b.note, 600),
    guess: ['Aina', 'Anan', 'Both'].includes(b.guess) ? b.guess : '',
    looking: text(b.looking, 160)
  };
  if (row.attending === 'No') { row.guests = '0'; row.guess = ''; row.looking = ''; }
  if (!row.name || !row.side || !['Yes','No'].includes(b.attending))
    return res.status(400).json({error: 'Please add your name, side and whether you will attend.'});
  queue = queue.then(async () => {
    await fs.mkdir(dataDir, {recursive: true});
    const rows = [...await load(), row];
    await fs.writeFile(jsonFile + '.tmp', JSON.stringify(rows, null, 2));
    await fs.rename(jsonFile + '.tmp', jsonFile);
    // The .xlsx write fails while the file is open in Excel; the RSVP is already safe in the JSON file
    await workbook(rows).xlsx.writeFile(xlsxFile).catch(e => console.warn('Excel busy:', e.message));
    res.json({ok: true});
  }).catch(e => { console.error(e); res.status(500).json({error: 'Could not save. Please try again.'}); });
});

app.get('/api/rsvp/export', async (req, res) => {
  if (req.query.key !== KEY) return res.status(403).send('Wrong key');
  res.attachment('Aina-Anan-RSVP.xlsx');
  await workbook(await load()).xlsx.write(res);
  res.end();
});

// Minimal admin page: enter the password to download the guest list as Excel
app.get('/admin', (req, res) => res.type('html').send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>RSVP Excel</title>
<body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 20px;text-align:center;color:#553844">
<h2 style="color:#6b2f47">Guest list (Excel)</h2>
<p>Enter the password, then download.</p>
<form onsubmit="event.preventDefault();location.href='/api/rsvp/export?key='+encodeURIComponent(this.k.value.trim())">
<input name="k" type="password" placeholder="Password" style="padding:12px;width:100%;border:1px solid #ccc;border-radius:10px;font-size:16px" required>
<button style="margin-top:14px;padding:12px 28px;border:0;border-radius:30px;background:#6b2f47;color:#fff;font-size:16px;cursor:pointer">Download Excel</button>
</form></body>`));

app.use(express.static(path.join(root, '../client/dist')));
app.listen(PORT, () => console.log(`Site:  http://localhost:${PORT}\nExcel: http://localhost:${PORT}/api/rsvp/export?key=${KEY}`));
