// Vercel serverless function: validates an RSVP and forwards it to a Google Sheet through an Apps Script web app.
// Requires the SHEET_URL environment variable (Vercel > Settings > Environment Variables).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error: 'Method not allowed'});
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const text = (v, n) => String(v ?? '').trim().slice(0, n);
  const row = {
    time: new Date().toLocaleString('en-GB', {timeZone: 'Asia/Dhaka'}),
    name: text(b.name, 80), contact: text(b.contact, 80), side: text(b.side, 40),
    attending: b.attending === 'Yes' ? 'Yes' : 'No',
    guests: ['1', '2', '3', '4', '5+'].includes(b.guests) ? b.guests : '1',
    note: text(b.note, 600),
    guess: ['Aina', 'Anan', 'Both'].includes(b.guess) ? b.guess : '',
    looking: text(b.looking, 160)
  };
  if (row.attending === 'No') { row.guests = '0'; row.guess = ''; row.looking = ''; }
  if (!row.name || !row.side || !['Yes', 'No'].includes(b.attending))
    return res.status(400).json({error: 'Please add your name, side and whether you will attend.'});
  if (!process.env.SHEET_URL) return res.status(500).json({error: 'Server is not set up yet (SHEET_URL missing).'});
  try {
    const r = await fetch(process.env.SHEET_URL, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(row), redirect: 'follow'});
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.ok) throw new Error('sheet');
    res.json({ok: true});
  } catch (e) {
    console.error(e);
    res.status(500).json({error: 'Could not save. Please try again.'});
  }
}
