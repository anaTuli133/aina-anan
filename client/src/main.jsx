import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import c from './config.js';
import './style.css';

const pic = n => `/pictures/${n}.jpg`;
const gallery = ['umbrella', 'happy-place', 'rain-dance', 'festive-split', 'movie-night', 'sleepy', 'portraits', 'sweet-look', 'together', 'floral-circles'];
const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${c.venue} ${c.area}`);

function Countdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((new Date(c.date) - now) / 1000));
  return <div className="count">{[['days', s / 86400], ['hours', s / 3600 % 24], ['minutes', s / 60 % 60], ['seconds', s % 60]]
    .map(([l, v]) => <div key={l}><b>{Math.floor(v)}</b><span>{l}</span></div>)}</div>;
}

// Background music from YouTube (hidden player). Starts when the guest taps the seal.
const YT_ID = '7HDmBvgjASQ';
let yt = null, ytReady = false, ytWanted = false, ytFailed = false;
function loadYouTube() {
  if (window.YT?.Player || document.getElementById('yt-api')) return;
  const t = document.createElement('script'); t.id = 'yt-api'; t.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(t);
}
window.onYouTubeIframeAPIReady = () => {
  yt = new window.YT.Player('yt-holder', {
    videoId: YT_ID, width: '200', height: '200',
    playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, modestbranding: 1 },
    events: {
      onReady: () => { ytReady = true; yt.setVolume(70); if (ytWanted) yt.playVideo(); },
      onStateChange: e => { if (e.data === 0) { yt.seekTo(0); yt.playVideo(); } }, // loop
      onError: () => { ytFailed = true; window.dispatchEvent(new Event('yt-failed')); }
    }
  });
};
// call this directly from a tap so phones allow the sound
function playMusic(on) { ytWanted = on; if (ytReady) on ? yt.playVideo() : yt.pauseVideo(); }

function Music({ on, setOn }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadYouTube(); const f = () => setFailed(true); window.addEventListener('yt-failed', f); return () => window.removeEventListener('yt-failed', f); }, []);
  // soft chime melody only if YouTube could not play
  useEffect(() => {
    if (!on || !failed) return;
    const ctx = new AudioContext(); let i = 0;
    const notes = [523, 659, 784, 1047, 784, 659, 587, 740, 880, 740, 440, 523, 659, 523];
    const timer = setInterval(() => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = notes[i++ % notes.length];
      g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7);
    }, 520);
    return () => { clearInterval(timer); ctx.close(); };
  }, [on, failed]);
  return <>
    <div className="yt-box" aria-hidden="true"><div id="yt-holder" /></div>
    <button className="music" onClick={() => { playMusic(!on); setOn(!on); }} aria-label={on ? 'Pause music' : 'Play music'}>{on ? '❚❚' : '♪'}</button>
  </>;
}

const SIDES = [['Bride’s family / friend', 'Prova’s side'], ['Groom’s family / friend', 'Anan’s side']];
const GUESS = [['Prova', 'Prova'], ['Anan', 'Anan'], ['Both', 'Both, the hall will shake']];
const LOOKING = ['Seeing the couple', 'The dinner', 'Photos with everyone', 'Dua together', 'All of it'];
const phoneOk = v => /^(\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g, ''));

function Rsvp() {
  const [f, setF] = useState({ name: '', contact: '', side: '', attending: '', guests: 1, guess: '', looking: [], note: '' });
  const [state, setState] = useState(''), [error, setError] = useState('');
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const toggle = v => setF(p => ({ ...p, looking: p.looking.includes(v) ? p.looking.filter(x => x !== v) : [...p.looking, v] }));
  const yes = f.attending === 'Yes', first = f.name.trim().split(/\s+/)[0];
  async function send(e) {
    e.preventDefault();
    if (!phoneOk(f.contact)) return setError('Please enter a mobile number like 01XXXXXXXXX.');
    if (!f.side) return setError('Please tell us whose side you are on.');
    if (!f.attending) return setError('Please tell us if you will join us.');
    setState('sending'); setError('');
    try {
      const body = { ...f, contact: f.contact.replace(/[\s-]/g, ''), guests: f.guests >= 5 ? '5+' : String(f.guests), looking: f.looking.join(', ') };
      const r = await fetch('/api/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error);
      setState('done');
    } catch (err) { setState(''); setError(err.message || 'Could not send. Check your internet and try again.'); }
  }
  if (state === 'done') return <div className="pass" role="status">
    <div className="pass-top">
      <p className="script">Thank you, {first}</p>
      <p>{yes ? 'Your place is kept for you. We can’t wait to celebrate together.' : 'We will miss you very much. Please keep us in your dua.'}</p>
    </div>
    <div className="pass-bottom">
      {yes ? <><span>Admit</span><b>{f.guests >= 5 ? '5+' : f.guests}</b><span>{f.guests === 1 ? 'guest' : 'guests'}</span>
        <small>{c.dateText} · 7:00 PM<br />{c.venue}, {c.area}</small></>
        : <img src={pic('sleepy')} alt="The couple resting together" />}
    </div>
  </div>;
  return <form className="reply" onSubmit={send} noValidate>
    <header className="reply-head">
      <span className="star" aria-hidden="true">✦</span>
      <p className="script">Will you join us?</p>
      <p>Kindly reply, so we can keep a seat for you.</p>
    </header>

    <label className="line">Your name<input required maxLength="80" autoComplete="name" value={f.name} onChange={e => set('name', e.target.value)} /></label>
    <label className="line">Mobile number<input required type="tel" inputMode="tel" autoComplete="tel" maxLength="16" placeholder="01XXXXXXXXX" value={f.contact} onChange={e => set('contact', e.target.value)} /></label>

    <fieldset><legend>Whose side are you on?</legend><div className="chips">
      {SIDES.map(([v, t]) => <button type="button" key={v} aria-pressed={f.side === v} onClick={() => set('side', v)}>{t}</button>)}
    </div></fieldset>

    <fieldset><legend>Your reply</legend><div className="tiles">
      <button type="button" aria-pressed={yes} onClick={() => set('attending', 'Yes')}><b>Joyfully accept</b><span>InshaAllah, I will be there</span></button>
      <button type="button" aria-pressed={f.attending === 'No'} onClick={() => set('attending', 'No')}><b>Regretfully decline</b><span>With love and dua</span></button>
    </div></fieldset>

    {yes && <>
      <fieldset><legend>How many seats should we keep? <em>(including you)</em></legend>
        <div className="stepper">
          <button type="button" aria-label="One fewer" disabled={f.guests <= 1} onClick={() => set('guests', f.guests - 1)}>−</button>
          <output aria-live="polite"><b>{f.guests >= 5 ? '5+' : f.guests}</b><span className="seats" aria-hidden="true">{Array.from({ length: f.guests }, (_, i) => <i key={i} />)}</span></output>
          <button type="button" aria-label="One more" disabled={f.guests >= 5} onClick={() => set('guests', f.guests + 1)}>+</button>
        </div></fieldset>

      <fieldset><legend>A little bet: who will say “Kobul” louder?</legend><div className="chips">
        {GUESS.map(([v, t]) => <button type="button" key={v} aria-pressed={f.guess === v} onClick={() => set('guess', f.guess === v ? '' : v)}>{t}</button>)}
      </div></fieldset>

      <fieldset><legend>What are you most excited for? <em>(pick any)</em></legend><div className="chips">
        {LOOKING.map(v => <button type="button" key={v} aria-pressed={f.looking.includes(v)} onClick={() => toggle(v)}>{v}</button>)}
      </div></fieldset>
    </>}

    <label className="ruled">A dua, a memory, or advice for married life<textarea rows="4" maxLength="600" value={f.note} onChange={e => set('note', e.target.value)} /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="send" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my reply'}</button>
    <p className="fine">Every wish is read by the two of us.</p>
  </form>;
}


// ---------- Opening doors cover ----------
const Lotus = ({ style }) => <svg className="lotus" style={style} viewBox="0 0 100 150" aria-hidden="true">
  <path d="M50 70V150" stroke="#e6d3a3" strokeWidth="1.2" fill="none" />
  <path d="M50 4C61 22 61 46 50 68C39 46 39 22 50 4Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4" />
  <path d="M50 68C28 66 8 52 4 26C26 28 42 44 50 68Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4" />
  <path d="M50 68C72 66 92 52 96 26C74 28 58 44 50 68Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4" />
  <circle cx="50" cy="71" r="5" fill="#e2c27a" stroke="#c9a24f" strokeWidth="1.2" />
</svg>;
const Door = ({ side }) => <div className={'door ' + side}>
  <div className="pill"><Lotus style={{ top: '13%' }} /><Lotus style={{ top: '62%' }} /></div>
</div>;

// confetti burst from the seal, keeps drifting while the doors open
function confetti(canvas, ox, oy) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const cols = ['#e2c27a', '#c9a24f', '#f0b6c6', '#c9bdee', '#a9c9ae', '#f6dce4'];
  const bits = Array.from({ length: 110 }, () => {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, w: 4 + Math.random() * 5, h: 3 + Math.random() * 4,
      r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0], life: 0, max: 150 + Math.random() * 90
    };
  });
  let raf;
  (function tick() {
    g.clearRect(0, 0, W, H); let alive = 0;
    for (const b of bits) {
      if (b.life++ > b.max) continue; alive++;
      b.vx *= .985; b.vy = b.vy * .985 + .13; b.x += b.vx + Math.sin(b.life / 14 + b.r) * .4; b.y += b.vy; b.r += b.vr;
      g.save(); g.globalAlpha = Math.min(1, (b.max - b.life) / 40); g.translate(b.x, b.y); g.rotate(b.r);
      g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore();
    }
    if (alive) raf = requestAnimationFrame(tick); else g.clearRect(0, 0, W, H);
  })();
  return () => cancelAnimationFrame(raf);
}

function Cover({ stage, onOpen, canvasRef, sealRef }) {
  return <div className={'cover' + (stage >= 1 ? ' burst' : '') + (stage >= 2 ? ' open' : '') + (stage >= 3 ? ' gone' : '')} inert={stage ? '' : undefined}>
    <Door side="l" /><Door side="r" /><div className="seam" />
    <div className="welcome"><h2 className="script">Welcome</h2><p>Tap the seal to open our invitation</p></div>
    <div className="seal-wrap"><button ref={sealRef} className="seal" onClick={onOpen} aria-label="Open the invitation"><span>A &amp; A</span></button></div>
    <canvas ref={canvasRef} className="confetti" aria-hidden="true" />
  </div>;
}

function App() {
  const [stage, setStage] = useState(0), [music, setMusic] = useState(false), [zoom, setZoom] = useState(null);
  const dlg = useRef(), canvasRef = useRef(), sealRef = useRef(), stopConfetti = useRef(), timers = useRef([]);
  // 0 closed, 1 seal tapped + confetti, 2 doors swing open, 3 cover fades away
  useEffect(() => { document.documentElement.style.overflow = stage < 3 ? 'hidden' : ''; }, [stage]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); stopConfetti.current?.(); }, []);
  function openInvite() {
    if (stage) return;
    setStage(1); setMusic(true); playMusic(true); // music must start straight from the tap
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = sealRef.current.getBoundingClientRect();
      stopConfetti.current = confetti(canvasRef.current, r.left + r.width / 2, r.top + r.height / 2);
    }
    timers.current = [setTimeout(() => setStage(2), 700), setTimeout(() => setStage(3), 2500)];
  }
  useEffect(() => { if (zoom !== null) { if (!dlg.current.open) dlg.current.showModal(); } else dlg.current.close(); }, [zoom]);
  const move = d => setZoom(z => (z + d + gallery.length) % gallery.length);

  return <>
    <div className="petals" aria-hidden="true">{Array.from({ length: 18 }, (_, i) =>
      <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-i * 1.3}s`, animationDuration: `${11 + i % 6 * 2}s` }} />)}</div>

    <Cover stage={stage} onOpen={openInvite} canvasRef={canvasRef} sealRef={sealRef} />
    <Music on={music} setOn={setMusic} />

    <main>
      <header>
        <nav>{['story', 'venue', 'gallery', 'rsvp'].map(x => <a key={x} href={'#' + x}>{x === 'rsvp' ? 'RSVP' : x[0].toUpperCase() + x.slice(1)}</a>)}</nav>
        <div className="hero">
          <div className="invite">
            <p className="bismillah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ</p>
            <p className="trans">In the name of Allah, the Most Gracious, the Most Merciful</p>
            <p className="lead">Together with their families</p>
            <h1 className="pair" aria-label={`${c.bride} and ${c.groom}`}>
              <span className="who"><span className="nm">{c.brideShort}</span><small>{c.brideParents}</small></span>
              <span className="and" aria-hidden="true"><i>♥</i><b>AND</b></span>
              <span className="who"><span className="nm">{c.groomShort}</span><small>{c.groomParents}</small></span>
            </h1>
            <p className="lead">cordially invite you to celebrate their wedding</p>
            <p className="date">{c.dateText}</p>
            <Countdown />
          </div>
          <div className="arch"><img src={pic('proposal')} alt="Prova and Anan" /></div>
        </div>
      </header>

      <section className="couple">
        <figure><div className="arch" style={{ background: '#fdfaf3' }}><img src={pic('groom')} alt="The groom in an ivory sherwani" /></div><figcaption><span className="script">Anan</span>{c.groom}</figcaption></figure>
        <figure><div className="arch" style={{ background: '#fff6ed' }}><img src={pic('bride')} alt="The bride holding white flowers" /></div><figcaption><span className="script">Prova</span>{c.bride}</figcaption></figure>
      </section>

      <section id="story" className="story"><h2>Our story</h2><img loading="lazy" src={pic('our-story')} alt="Our story: Two hearts, one beautiful beginning" /></section>
      <section id="venue">
        <h2>Venue and schedule</h2>
        <div className="venue">
          <a className="map" href={maps} target="_blank" rel="noreferrer" aria-label="Open the venue in Google Maps">
            <iframe title="Venue map" loading="lazy" tabIndex="-1" src={`https://www.google.com/maps?q=${encodeURIComponent(c.venue + ' ' + c.area)}&output=embed`} />
            <span className="btn">Open in Google Maps</span>
          </a>
          <div><h3>{c.venue}</h3><p>{c.area}</p>
            <ol>{c.schedule.map(([t, h, d]) => <li key={h}><b>{t}</b><strong>{h}</strong><span>{d}</span></li>)}</ol></div>
        </div>
        <div className="card dress"><h3>A little dress code note</h3>
          <p>To let the bride shine in her traditional attire, we kindly request our guests <b>not to wear red</b> (including crimson, scarlet or bright maroon). Pastels, emerald, navy, gold and beige are all lovely.</p>
          <div className="dots">{['#f3c9d3', '#d9cdef', '#c5dcc9', '#1f7a5a', '#233a6b', '#c9a14e', '#e8d9bd'].map(x => <i key={x} style={{ background: x }} />)}</div></div>
      </section>

      <section id="gallery">
        <h2>Our little moments</h2>
        <div className="gallery">{gallery.map((n, i) => <button key={n} onClick={() => setZoom(i)}><img loading="lazy" src={pic(n)} alt={'Open picture: ' + n.replace('-', ' ')} /></button>)}</div>
      </section>

      <section className="invites">
        <h2>Keep our invitation</h2>
        <div><a href={pic('invitation')} download="Prova-Anan-Wedding-Invitation.jpg"><img loading="lazy" src={pic('invitation')} alt="Wedding invitation" /><span className="btn">Download</span></a></div>
      </section>

      <section id="rsvp"><h2>RSVP</h2><p className="sub">Your presence and your dua will make our day complete.</p><Rsvp /></section>
      <footer><p className="script">Prova &amp; Anan</p><p>03 . 01 . 2027, with love and gratitude</p></footer>
    </main>

    <dialog ref={dlg} onClose={() => setZoom(null)} onClick={e => e.target === dlg.current && setZoom(null)}
      onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
      {zoom !== null && <><img src={pic(gallery[zoom])} alt="" /><div><button onClick={() => move(-1)}>Previous</button><button onClick={() => setZoom(null)}>Close</button><button onClick={() => move(1)}>Next</button></div></>}
    </dialog>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
