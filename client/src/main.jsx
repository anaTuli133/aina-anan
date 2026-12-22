import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import c from './config.js';
import icons from './icons.js';
import './style.css';

const pic = n => `/pictures/${n}.jpg`;
const gallery = ['happy-place','festive-split','rain-dance','sweet-look','umbrella','floral-circles','movie-night','portraits','sleepy'];
const place = encodeURIComponent(`${c.venue} ${c.area}`);
const maps = 'https://www.google.com/maps/search/?api=1&query=' + place;
const directions = 'https://www.google.com/maps/dir/?api=1&destination=' + place;

const Mono = () => <div className="mono" role="img" aria-label="A and A monogram"><span>A</span><i>&amp;</i><span>A</span></div>;

// ---------- Couple illustration ----------
// Animated scene: the groom walks in from the left and the bride from the right.
// The groom kneels and offers a bouquet (T1), the bride is surprised and then shy (T1B),
// and finally she holds the flowers with a smile while he stands up (T2).
// The scene plays when it scrolls into view, resets when it leaves, and loops with a pause.
// Tap it to replay. All times are in seconds.
const T1 = 3.05, T1B = 4.5, T2 = 5.85;
const LOOP_GAP = 5; // seconds to hold the final pose before the loop restarts

// Sprite layout, in pixels of a SW x SH stage. GROUND is the y position of the floor.
const SW = 640, SH = 530, GROUND = 516;
// x = left edge, w/h = sprite size, dy = how far below the ground line the sprite sits
// (the bride's hem hangs a few pixels lower than the groom's shoes).
const SP = {
  gw: {src: 'groom-walk', x: 7, w: 253, h: 496, dy: 0},
  bw: {src: 'bride-walk', x: 289, w: 281, h: 473, dy: 6},
  gk: {src: 'groom-kneel', x: 14, w: 342, h: 409, dy: 0},
  bs: {src: 'bride-surprised', x: 352, w: 255, h: 497, dy: 6},
  bh: {src: 'bride-shy', x: 370, w: 197, h: 461, dy: 6},
  gs: {src: 'groom-stand', x: 140, w: 165, h: 483, dy: 0},
  bm: {src: 'bride-smile', x: 368, w: 231, h: 491, dy: 6},
};
const BRIDE = .92; // scale for the bride sprites so she does not look taller than the groom

// Converts a sprite key to percentage-based CSS position, scaling the bride around her centre.
const at = k => { const s = SP[k], f = k[0] === 'b' ? BRIDE : 1, w = s.w * f;
  return {left: (s.x + (s.w - w) / 2) / SW * 100 + '%', width: w / SW * 100 + '%', bottom: (SH - GROUND - s.dy) / SH * 100 + '%'}; };
// Hearts and petals that burst out when the bride takes the flowers
const BURST = Array.from({length: 16}, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 2 ? .25 : 0), d = 60 + (i * 37) % 70;
  return {dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d * .8 - 40), r: (i * 53) % 360, t: i % 4 === 0 ? 'h' : 'p', del: (i % 5) * .05};
});
function Lyr({k, cls = '', alt = '', children}) { return <div className={'lyr ' + k + ' ' + cls} style={at(k)}><i className="sh"/>{children || <div className="wd"><img src={`/pictures/duo-${SP[k].src}.webp`} alt={alt} draggable="false"/></div>}</div>; }
function CoupleArt() {
  const box = useRef(null), timers = useRef([]), live = useRef(false);
  const [phase, setPhase] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'wait');
  const [run, setRun] = useState(0);
  const reduced = useRef(phase === 'done');
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  // Play from the start, hold the final pose for LOOP_GAP seconds, fade out, then play again
  const start = () => {
    clear(); live.current = true;
    setRun(r => r + 1); setPhase('go');
    timers.current = [
      setTimeout(() => setPhase('out'), (T2 + .6 + LOOP_GAP) * 1000),
      setTimeout(start, (T2 + .6 + LOOP_GAP + .6) * 1000),
    ];
  };
  // Start when at least 45% of the scene is visible; reset once it leaves the screen
  useEffect(() => {
    if (reduced.current) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.intersectionRatio >= .45 && !live.current) start();
      else if (!e.isIntersecting && live.current) { clear(); live.current = false; setPhase('wait'); }
    }), {threshold: [0, .45]});
    io.observe(box.current);
    return () => { io.disconnect(); clear(); };
  }, []);
  const replay = () => { if (!reduced.current && live.current) start(); };
  return <div className="art">
    <div ref={box} className={'duo ' + phase} onClick={replay} style={{'--t1': T1 + 's', '--t1b': T1B + 's', '--t2': T2 + 's'}}>
      <div className="stage" key={run}>
        <Lyr k="gw"/>
        <Lyr k="bw"/>
        <Lyr k="gk"/>
        <Lyr k="bs"/>
        <Lyr k="bh"/>
        <Lyr k="gs"/>
        <Lyr k="bm" alt="Illustration: the groom kneels with a bouquet and the bride accepts it with a smile"/>
        {phase === 'go' && <span className="cburst" aria-hidden="true">
          {BURST.map((b, i) => <i key={i} className={b.t} style={{'--dx': b.dx + 'px', '--dy': b.dy + 'px', '--r': b.r + 'deg', animationDelay: (T2 + .12 + b.del) + 's'}}>{b.t === 'h' ? '♥' : ''}</i>)}
        </span>}
        {phase === 'go' && <><b className="hf a1" aria-hidden="true">♥</b><b className="hf a2" aria-hidden="true">♥</b><b className="hf b1" aria-hidden="true">♥</b></>}
      </div>
    </div>
  </div>;
}

function Nav() {
  const [open, setOpen] = useState(false);
  return <nav className={open ? 'open' : ''} onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
    <button type="button" className="logo" aria-label="Back to top" onClick={() => { setOpen(false); window.scrollTo({top: 0, behavior: 'smooth'}); }}><Mono/></button>
    <button type="button" className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><i/><i/><i/></button>
    <div className="links">{['story', 'venue', 'gallery', 'rsvp'].map(x => <a key={x} href={'#' + x} onClick={() => setOpen(false)}>{x === 'rsvp' ? 'RSVP' : x[0].toUpperCase() + x.slice(1)}</a>)}</div>
  </nav>;
}

function Countdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((new Date(c.date) - now) / 1000));
  return <div className="count">{[['days', s/86400], ['hours', s/3600%24], ['minutes', s/60%60], ['seconds', s%60]]
    .map(([l, v]) => <div key={l}><b>{Math.floor(v)}</b><span>{l}</span></div>)}</div>;
}

// ---------- Background music ----------
// Plays /music.mp3 when the guest taps the seal. If the browser refuses to play the file,
// a hidden YouTube player is used as a fallback.
const YT_ID = '7HDmBvgjASQ';
let yt = null, ytReady = false, ytWanted = false;
function loadYouTube() {
  if (window.YT?.Player || document.getElementById('yt-api')) return;
  const t = document.createElement('script'); t.id = 'yt-api'; t.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(t);
}
window.onYouTubeIframeAPIReady = () => {
  yt = new window.YT.Player('yt-holder', {
    videoId: YT_ID, width: '200', height: '200',
    playerVars: {playsinline: 1, controls: 0, disablekb: 1, rel: 0, modestbranding: 1},
    events: {
      onReady: () => { ytReady = true; yt.setVolume(70); if (ytWanted) yt.playVideo(); },
      onStateChange: e => { if (e.data === 0) { yt.seekTo(0); yt.playVideo(); } }, // loop the video
      onError: () => window.dispatchEvent(new Event('yt-failed'))
    }
  });
};
const audio = typeof Audio !== 'undefined' ? Object.assign(new Audio('/music.mp3'), {loop: true, preload: 'auto', volume: .7}) : null;
// Must be called directly from a tap handler, otherwise phones block the sound.
// The mp3 also works inside in-app browsers (Instagram, WhatsApp), where YouTube embeds often do not.
function playMusic(on) {
  ytWanted = on;
  if (!on) { audio?.pause(); if (ytReady) yt.pauseVideo(); return; }
  const fallback = () => { loadYouTube(); if (ytReady) yt.playVideo(); };
  if (!audio) return fallback();
  audio.play().catch(fallback);
}

function Music({on, setOn}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { const f = () => setFailed(true); window.addEventListener('yt-failed', f); return () => window.removeEventListener('yt-failed', f); }, []);
  // Last resort: a soft synthesized chime if YouTube fails as well
  useEffect(() => {
    if (!on || !failed) return;
    const ctx = new AudioContext(); let i = 0;
    const notes = [523,659,784,1047,784,659,587,740,880,740,440,523,659,523];
    const timer = setInterval(() => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = notes[i++ % notes.length];
      g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7);
    }, 520);
    return () => { clearInterval(timer); ctx.close(); };
  }, [on, failed]);
  return <>
    <div className="yt-box" aria-hidden="true"><div id="yt-holder"/></div>
    <button className="music" onClick={() => { playMusic(!on); setOn(!on); }} aria-label={on ? 'Pause music' : 'Play music'}>{on ? '❚❚' : '♪'}</button>
  </>;
}

function Rsvp() {
  const [f, setF] = useState({name:'', contact:'', side:'', attending:'', guests:1, note:''});
  const [state, setState] = useState(''), [error, setError] = useState('');
  const set = (k, v) => setF(p => ({...p, [k]: v}));
  const yes = f.attending === 'Yes';
  async function send(e) {
    e.preventDefault();
    if (!f.name.trim()) return setError('Please enter your full name.');
    if (!f.side) return setError('Please choose your relation or side.');
    if (!f.attending) return setError('Please let us know if you will attend.');
    setState('sending'); setError('');
    try {
      const r = await fetch('/api/rsvp', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({...f, guests: f.guests >= 5 ? '5+' : String(f.guests)})});
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error);
      setState('done');
    } catch (err) { setState(''); setError(err.message || 'Could not send. Check your internet and try again.'); }
  }
  if (state === 'done') return <div className="thanks" role="status"><p className="script">Thank you!</p>
    <p>{f.name.trim()}, {yes ? 'we can’t wait to celebrate with you!' : 'we will miss you and thank you for your love.'}</p></div>;
  return <form onSubmit={send} noValidate>
    <div><label htmlFor="name">Full name *</label><input type="text" id="name" maxLength="80" autoComplete="name" value={f.name} onChange={e => set('name', e.target.value)}/></div>
    <div className="two">
      <div><label htmlFor="contact">Phone or email</label><input type="text" id="contact" maxLength="80" placeholder="Optional" value={f.contact} onChange={e => set('contact', e.target.value)}/></div>
      <div><label htmlFor="side">Relation / side *</label><select id="side" value={f.side} onChange={e => set('side', e.target.value)}>
        <option value="">Choose one</option><option>Bride's Family/Friend</option><option>Groom's Family/Friend</option><option>Mutual Guest</option></select></div>
    </div>
    <div><span className="lbl">Will you attend? *</span><div className="radios">
      {[['Yes', 'yes', 'Joyfully Accepts', "Yes, I'll be there"], ['No', 'no', 'Regretfully Declines', "No, I can't make it"]].map(([v, k, t, s]) =>
        <label key={v} className={`radio-card ${k}${f.attending === v ? ' on' : ''}`}><input type="radio" name="att" checked={f.attending === v} onChange={() => set('attending', v)}/>{t}<small>{s}</small></label>)}
    </div></div>
    <div><span className="lbl">Total guests attending (including yourself)</span><div className={'pills' + (yes ? '' : ' off')} role="group" aria-label="Number of guests">
      {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} disabled={!yes} className={f.guests === n ? 'on' : ''} aria-pressed={f.guests === n} onClick={() => set('guests', n)}>{n === 5 ? '5+' : n}</button>)}
    </div></div>
    <div><label htmlFor="note">Special note or wishes for the couple</label><textarea id="note" maxLength="600" value={f.note} onChange={e => set('note', e.target.value)}/></div>
    {error && <p className="err" role="alert">{error}</p>}
    <div style={{textAlign: 'center'}}><button className="send" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send RSVP'}</button></div>
  </form>;
}

function Flip({name, icon, line}) {
  const [on, setOn] = useState(false);
  return <button type="button" className={'flip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setOn(!on)}>
    <span className="in"><span className="face" aria-hidden={on}><i>{icon}</i><b>{name}</b><small>tap to flip</small></span>
    <span className="face back" aria-hidden={!on}>{line}</span></span></button>;
}

function Story() {
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), {threshold: .6});
    document.querySelectorAll('#story .dash, #story .join').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  function dua() {
    setBurst(true);
    setTimeout(() => {
      setBurst(false);
      const note = document.getElementById('note');
      (note || document.getElementById('rsvp'))?.scrollIntoView({behavior: 'smooth', block: 'center'});
      note?.focus({preventScroll: true});
    }, 1600);
  }
  return <section id="story" className="ref"><div className="corners" aria-hidden="true"><i/><i/><i/><i/></div>
  <h2 className="script">Our Story</h2>
  <div className="tl">
    <div className="col">
      <img className="fig" loading="lazy" src="/pictures/story/anan-grad.jpg" alt="Anan as a graduate"/>
      <i className="dash"/>
      <div className="stop"><img loading="lazy" src="/pictures/story/govt-lab.jpg" alt=""/><b>Govt. Laboratory</b></div>
      <i className="dash"/>
      <div className="stop"><img loading="lazy" src="/pictures/story/dhaka-college.jpg" alt=""/><b>Dhaka College</b></div>
    </div>
    <div className="mid"><img loading="lazy" src="/pictures/story/strangers.jpg" alt="Strangers"/></div>
    <div className="col">
      <img className="fig" loading="lazy" src="/pictures/story/aina-grad.jpg" alt="Aina as a graduate"/>
      <i className="dash"/>
      <div className="stop"><img loading="lazy" src="/pictures/story/viqarunnisa.jpg" alt=""/><b>Viqarunnisa Noon</b></div>
      <i className="dash"/>
      <div className="stop"><img loading="lazy" src="/pictures/story/dhaka-city-college.jpg" alt=""/><b>Dhaka City College</b></div>
    </div>
  </div>
  <div className="join" aria-hidden="true">
    <svg viewBox="0 0 100 60" preserveAspectRatio="none"><path pathLength="1" d="M21 0C21 40 50 20 50 60"/><path pathLength="1" d="M79 0C79 40 50 20 50 60"/></svg>
    <span>♥</span>
  </div>
  <div className="flips"><Flip name="Anan" icon="📖" line="Quiet, studious & calm"/><Flip name="Aina" icon="💃🏻" line="Lively, creative & full of hobbies"/></div>
  <div className="meet"><img loading="lazy" src="/pictures/story/meet.jpg" alt="The two meet at AUST over a cup of coffee"/><span className="aust">AUST</span><p className="opp">Opposite poles, one miraculous hello</p><i className="dash"/>
    <img className="final" loading="lazy" src="/pictures/story/forever.jpg" alt="Aina and Anan as bride and groom"/><p className="script fe">Forever Begins – Alhamdulillah</p>
    <button type="button" className="dua" onClick={dua}>Send your dua 🤲</button></div>
  {burst && <div className="burst" aria-hidden="true">{Array.from({length: 24}, (_, i) => <i key={i} style={{left: `${(i * 41) % 100}%`, animationDelay: `${(i % 8) * .09}s`}}>{i % 2 ? '🌸' : '🤍'}</i>)}</div>}
  </section>;
}

function Venue() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(`${c.venue}, ${c.address}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }
  return <section id="venue" className="vn">
    <h2>Venue and schedule</h2>
    <p className="sub">An evening of love and blessings</p>
    <div className="loc">
      <a className="mapart" href={maps} target="_blank" rel="noreferrer" aria-label="Open the venue in Google Maps">
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="400" height="300" fill="#f6f1e8"/>
          <path d="M-10 40C60 20 120 70 170 50S280 0 420 30V-10H-10Z" fill="#dfeaf1"/>
          <path d="M250 150c40-20 90-10 110 20 18 28-10 70-60 76-44 5-84-14-92-44-6-24 10-42 42-52Z" fill="#e2eedb"/>
          <g stroke="#fff" strokeLinecap="round" fill="none">
            <path d="M-10 230L410 120" strokeWidth="16"/><path d="M120 -10L170 310" strokeWidth="12"/><path d="M-10 120L420 210" strokeWidth="9"/>
            <path d="M300 -10L250 310" strokeWidth="9"/><path d="M40 310L90 90" strokeWidth="7"/><path d="M340 70L420 90" strokeWidth="7"/>
          </g>
          <path d="M-10 230L410 120" stroke="#cfd3e8" strokeWidth="5" strokeLinecap="round" fill="none"/>
        </svg>
        <span className="pin" aria-hidden="true"><i/></span>
        <span className="pin-label">{c.venue}</span>
      </a>
      <div className="loc-info">
        <p className="eyebrow">Where</p>
        <h3>{c.venue}</h3>
        <p className="addr">{c.address}</p>
        <p className="when">{c.dateText} · 7:00 PM</p>
        <div className="actions">
          <a className="btn" href={maps} target="_blank" rel="noreferrer">Open in Google Maps</a>
          <a className="btn ghost" href={directions} target="_blank" rel="noreferrer">Get directions</a>
          <button type="button" className="btn ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy address'}</button>
        </div>
      </div>
    </div>
    <div className="stage">{c.schedule.map(([t, h, d], i) => <div className="ev" key={h}>
      <div className="ico" aria-hidden="true" dangerouslySetInnerHTML={{__html: icons[i]}}/>
      <div className="t">{t}</div><h3>{h}</h3><p>{d}</p></div>)}</div>
    <p className="note">{c.note}</p>
    <div className="dress2">
      <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37" fill="#fff" stroke="#c9a45c" strokeWidth="2"/><path d="M28 20h24l-3 12 9 32H22l9-32z" fill="#c0262d" opacity=".9"/><circle cx="40" cy="40" r="30" fill="none" stroke="#3c2d33" strokeWidth="5"/><path d="M19 61L61 19" stroke="#3c2d33" strokeWidth="5" strokeLinecap="round"/></svg>
      <div>
        <span className="badge">Important</span>
        <h3>Please do not wear red</h3>
        <p>To let the bride shine in her traditional bridal attire, we <b className="hl">strictly request</b> our beloved guests and relatives <b className="redhl">not to wear Red</b> (including crimson, scarlet, or bright maroon). Feel free to wear pastel shades, emerald green, navy, gold, beige, or any other festive colors!</p>
        <div className="dots">{['#f7dfe4','#e3d9f1','#0f7a5a','#1f2f5a','#c9a45c','#e8dcc4'].map(x => <i key={x} style={{background: x}}/>)}<i className="no" title="Please avoid red"/></div>
      </div>
    </div>
  </section>;
}

// ---------- Opening doors cover (shown until the guest taps the seal) ----------
const Lotus = ({style}) => <svg className="lotus" style={style} viewBox="0 0 100 150" aria-hidden="true">
  <path d="M50 70V150" stroke="#e6d3a3" strokeWidth="1.2" fill="none"/>
  <path d="M50 4C61 22 61 46 50 68C39 46 39 22 50 4Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4"/>
  <path d="M50 68C28 66 8 52 4 26C26 28 42 44 50 68Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4"/>
  <path d="M50 68C72 66 92 52 96 26C74 28 58 44 50 68Z" fill="#f6dce4" stroke="#c9a24f" strokeWidth="1.4"/>
  <circle cx="50" cy="71" r="5" fill="#e2c27a" stroke="#c9a24f" strokeWidth="1.2"/>
</svg>;
const Door = ({side}) => <div className={'door ' + side}>
  <div className="pill"><Lotus style={{top: '13%'}}/><Lotus style={{top: '62%'}}/></div>
</div>;

// confetti burst from the seal, keeps drifting while the doors open
function confetti(canvas, ox, oy) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const cols = ['#e2c27a', '#c9a24f', '#f0b6c6', '#c9bdee', '#a9c9ae', '#f6dce4'];
  const bits = Array.from({length: 110}, () => {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
    return {x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, w: 4 + Math.random() * 5, h: 3 + Math.random() * 4,
      r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0], life: 0, max: 150 + Math.random() * 90};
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

function Cover({stage, onOpen, canvasRef, sealRef}) {
  return <div className={'cover' + (stage >= 1 ? ' burst' : '') + (stage >= 2 ? ' open' : '') + (stage >= 3 ? ' gone' : '')} inert={stage ? '' : undefined}>
    <Door side="l"/><Door side="r"/><div className="seam"/>
    <div className="welcome"><div className="plate"><h2 className="script">Welcome</h2><p>Tap the seal to open our invitation</p></div></div>
    <div className="seal-wrap"><button ref={sealRef} className="seal" onClick={onOpen} aria-label="Open the invitation"><Mono/></button></div>
    <canvas ref={canvasRef} className="confetti" aria-hidden="true"/>
  </div>;
}

function App() {
  const [stage, setStage] = useState(0), [music, setMusic] = useState(false), [zoom, setZoom] = useState(null);
  const dlg = useRef(), canvasRef = useRef(), sealRef = useRef(), stopConfetti = useRef(), timers = useRef([]);
  // Cover stages: 0 closed, 1 seal tapped + confetti, 2 doors swing open, 3 cover removed
  useEffect(() => { document.documentElement.style.overflow = stage < 3 ? 'hidden' : ''; }, [stage]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); stopConfetti.current?.(); }, []);
  function openInvite() {
    if (stage) return;
    setStage(1); setMusic(true); playMusic(true); // audio has to start inside the tap handler
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = sealRef.current.getBoundingClientRect();
      stopConfetti.current = confetti(canvasRef.current, r.left + r.width / 2, r.top + r.height / 2);
    }
    timers.current = [setTimeout(() => setStage(2), 650), setTimeout(() => setStage(3), 3000)];
  }
  useEffect(() => { if (zoom !== null) { if (!dlg.current.open) dlg.current.showModal(); } else dlg.current.close(); }, [zoom]);
  const move = d => setZoom(z => (z + d + gallery.length) % gallery.length);

  return <>
    <div className="petals" aria-hidden="true">{Array.from({length: 18}, (_, i) =>
      <i key={i} style={{left: `${(i*37)%100}%`, animationDelay: `${-i*1.3}s`, animationDuration: `${11 + i%6*2}s`}}/>)}</div>

    <Cover stage={stage} onOpen={openInvite} canvasRef={canvasRef} sealRef={sealRef}/>
    <Music on={music} setOn={setMusic}/>

    <main className={stage < 2 ? 'pre' : ''}>
      <Nav/>
      <header>
        <div className="inv">
          <p className="inv-ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ</p>
          <p className="inv-en">In the name of Allah, the Most Gracious, the Most Merciful</p>
          <p className="inv-line">Together with their families</p>
          <h1 className="formal">
            <span className="n">{c.bride}</span>
            <span className="par">Daughter of<br/>{c.brideParents.replace('D/O ', '').split(' & ')[0]}<br/>&amp; {c.brideParents.split(' & ')[1]}</span>
            <span className="heart" aria-label="and">♥</span>
            <span className="n">{c.groom}</span>
            <span className="par">Son of<br/>{c.groomParents.replace('S/O ', '').split(' & ')[0]}<br/>&amp; {c.groomParents.split(' & ')[1]}</span>
          </h1>
          <p className="inv-line">cordially invite you to celebrate their wedding</p>
          <p className="inv-date">{c.dateText}</p>
          <Countdown/>
        </div>
      </header>

      <section className="card-sec">
        <CoupleArt/>
      </section>

      <section className="couple">
        <figure><div className="arch" style={{background: '#fdfaf3'}}><img src={pic('groom')} alt="The groom in an ivory sherwani"/></div><figcaption><span className="script">Anan</span>The groom</figcaption></figure>
        <figure><div className="arch" style={{background: '#fff6ed'}}><img src={pic('bride')} alt="The bride holding white flowers"/></div><figcaption><span className="script">Aina</span>The bride</figcaption></figure>
      </section>

      <Story/>

      <Venue/>

      <section id="gallery">
        <Mono/>
        <h2>Our little moments</h2>
        <div className="gallery">{gallery.map((n, i) => <button key={n} onClick={() => setZoom(i)}><img loading="lazy" src={pic(n)} alt={'Open picture: ' + n.replace('-', ' ')}/></button>)}</div>
      </section>

      <section className="invites">
        <h2>Keep our invitation</h2>
        <div><a href={pic('invitation')} download="Aina-Anan-Wedding-Invitation.jpg"><img loading="lazy" src={pic('invitation')} alt="Wedding invitation"/><span className="btn">Download</span></a></div>
      </section>

      <section id="rsvp" className="ref"><h2 className="script">RSVP</h2><p className="sub">Your presence and your dua will make our day complete.<br/>Please let us know if you can join us.</p><Rsvp/></section>
      <footer><img className="foot-art" loading="lazy" src="/pictures/couple-footer.jpg" alt=""/><Mono/><p>03 . 01 . 2027, with love and gratitude</p><p>Made with lots of love by Anamika ❤️</p></footer>
    </main>

    <dialog ref={dlg} onClose={() => setZoom(null)} onClick={e => e.target === dlg.current && setZoom(null)}
      onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
      {zoom !== null && <><img src={pic(gallery[zoom])} alt=""/><div><button onClick={() => move(-1)}>Previous</button><button onClick={() => setZoom(null)}>Close</button><button onClick={() => move(1)}>Next</button></div></>}
    </dialog>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
