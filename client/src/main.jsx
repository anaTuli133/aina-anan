import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import c from './config.js';
import './style.css';

const pic = n => `/pictures/${n}.jpg`;
const gallery = ['umbrella','happy-place','holding-hands','rain-dance','festive-split','movie-night','sleepy','portraits','sweet-look','together','floral-circles'];
const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${c.venue} ${c.area}`);

function Countdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((new Date(c.date) - now) / 1000));
  return <div className="count">{[['days', s/86400], ['hours', s/3600%24], ['minutes', s/60%60], ['seconds', s%60]]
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
    playerVars: {playsinline: 1, controls: 0, disablekb: 1, rel: 0, modestbranding: 1},
    events: {
      onReady: () => { ytReady = true; yt.setVolume(70); if (ytWanted) yt.playVideo(); },
      onStateChange: e => { if (e.data === 0) { yt.seekTo(0); yt.playVideo(); } }, // loop
      onError: () => { ytFailed = true; window.dispatchEvent(new Event('yt-failed')); }
    }
  });
};
// call this directly from a tap so phones allow the sound
function playMusic(on) { ytWanted = on; if (ytReady) on ? yt.playVideo() : yt.pauseVideo(); }

function Music({on, setOn}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadYouTube(); const f = () => setFailed(true); window.addEventListener('yt-failed', f); return () => window.removeEventListener('yt-failed', f); }, []);
  // soft chime melody only if YouTube could not play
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
  const [f, setF] = useState({name:'', contact:'', side:'', attending:'', guests:'1', note:''});
  const [state, setState] = useState(''), [error, setError] = useState('');
  const set = (k, v) => setF(p => ({...p, [k]: v}));
  async function send(e) {
    e.preventDefault();
    if (!f.attending) return setError('Please tell us if you will attend.');
    setState('sending'); setError('');
    try {
      const r = await fetch('/api/rsvp', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(f)});
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error);
      setState('done');
    } catch (err) { setState(''); setError(err.message || 'Could not send. Check your internet and try again.'); }
  }
  if (state === 'done') return <div className="card thanks">
    <h2>Thank you!</h2>
    <p>{f.name}, {f.attending === 'Yes' ? 'we can’t wait to celebrate with you.' : 'we will miss you. Please keep us in your dua.'}</p>
    <img src={pic('sleepy')} alt="The couple resting together"/>
  </div>;
  return <form className="card" onSubmit={send}>
    <label>Full name<input required maxLength="80" value={f.name} onChange={e => set('name', e.target.value)}/></label>
    <label>Phone or email<input maxLength="80" placeholder="Optional" value={f.contact} onChange={e => set('contact', e.target.value)}/></label>
    <label>Your side<select required value={f.side} onChange={e => set('side', e.target.value)}>
      <option value="">Choose one</option><option>Bride’s family / friend</option><option>Groom’s family / friend</option></select></label>
    <fieldset><legend>Will you attend?</legend><div className="pills">
      {[['Yes','Joyfully accept'],['No','Regretfully decline']].map(([v, t]) =>
        <button type="button" key={v} aria-pressed={f.attending === v} onClick={() => set('attending', v)}>{t}</button>)}
    </div></fieldset>
    {f.attending !== 'No' && <fieldset><legend>Guests, including you</legend><div className="pills round">
      {['1','2','3','4','5+'].map(n => <button type="button" key={n} aria-pressed={f.guests === n} onClick={() => set('guests', n)}>{n}</button>)}
    </div></fieldset>}
    <label>Wishes for the couple<textarea rows="3" maxLength="600" value={f.note} onChange={e => set('note', e.target.value)}/></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send RSVP'}</button>
  </form>;
}

function App() {
  const [open, setOpen] = useState(false), [music, setMusic] = useState(false), [zoom, setZoom] = useState(null);
  const dlg = useRef();
  useEffect(() => { if (zoom !== null) { if (!dlg.current.open) dlg.current.showModal(); } else dlg.current.close(); }, [zoom]);
  const move = d => setZoom(z => (z + d + gallery.length) % gallery.length);

  return <>
    <div className="petals" aria-hidden="true">{Array.from({length: 18}, (_, i) =>
      <i key={i} style={{left: `${(i*37)%100}%`, animationDelay: `${-i*1.3}s`, animationDuration: `${11 + i%6*2}s`}}/>)}</div>

    <div className={'cover' + (open ? ' gone' : '')} inert={open ? '' : undefined}>
      <div className="arch">
        <p>You are invited to the wedding of</p>
        <h2 className="script">Prova &amp; Anan</h2>
        <img src={pic('proposal')} alt="Anan offering Prova a bouquet"/>
        <button className="seal" onClick={() => { setOpen(true); setMusic(true); playMusic(true); }}>P&amp;A</button>
        <p>Tap the seal to open</p>
      </div>
    </div>
    <Music on={music} setOn={setMusic}/>

    <main>
      <header>
        <nav>{['story','venue','gallery','rsvp'].map(x => <a key={x} href={'#' + x}>{x === 'rsvp' ? 'RSVP' : x[0].toUpperCase() + x.slice(1)}</a>)}</nav>
        <div className="hero">
          <div>
            <p className="lead">Together with their families</p>
            <h1 className="script">{c.bride}<em>&amp;</em>{c.groom}</h1>
            <p className="lead">cordially invite you to celebrate their wedding</p>
            <p className="date">{c.dateText}</p>
            <Countdown/>
          </div>
          <div className="arch"><img src={pic('proposal')} alt="Prova and Anan"/></div>
        </div>
      </header>

      <section className="couple">
        <figure><div className="arch" style={{background: '#fdfaf3'}}><img src={pic('groom')} alt="The groom in an ivory sherwani"/></div><figcaption><span className="script">Anan</span>The groom</figcaption></figure>
        <figure><div className="arch" style={{background: '#fff6ed'}}><img src={pic('bride')} alt="The bride holding white flowers"/></div><figcaption><span className="script">Prova</span>The bride</figcaption></figure>
      </section>

      <section id="story" className="story">
        <div className="polaroids"><img src={pic('sweet-look')} alt="The couple smiling at each other"/><img src={pic('holding-hands')} alt="Holding hands"/></div>
        <div><h2>Our story</h2><p>{c.story}</p></div>
      </section>

      <section id="venue">
        <h2>Venue and schedule</h2>
        <div className="venue">
          <a className="map" href={maps} target="_blank" rel="noreferrer" aria-label="Open the venue in Google Maps">
            <iframe title="Venue map" loading="lazy" tabIndex="-1" src={`https://www.google.com/maps?q=${encodeURIComponent(c.venue + ' ' + c.area)}&output=embed`}/>
            <span className="btn">Open in Google Maps</span>
          </a>
          <div><h3>{c.venue}</h3><p>{c.area}</p>
            <ol>{c.schedule.map(([t, h, d]) => <li key={h}><b>{t}</b><strong>{h}</strong><span>{d}</span></li>)}</ol></div>
        </div>
        <div className="card dress"><h3>A little dress code note</h3>
          <p>To let the bride shine in her traditional attire, we kindly request our guests not to wear <b>red</b> (including crimson, scarlet or bright maroon). Pastels, emerald, navy, gold and beige are all lovely.</p>
          <div className="dots">{['#f3c9d3','#d9cdef','#c5dcc9','#1f7a5a','#233a6b','#c9a14e','#e8d9bd'].map(x => <i key={x} style={{background: x}}/>)}</div></div>
      </section>

      <section id="gallery">
        <h2>Our little moments</h2>
        <div className="gallery">{gallery.map((n, i) => <button key={n} onClick={() => setZoom(i)}><img loading="lazy" src={pic(n)} alt={'Open picture: ' + n.replace('-', ' ')}/></button>)}</div>
      </section>

      <section className="invites">
        <h2>Keep our invitation</h2>
        <div><a href={pic('invitation')} download="Prova-Anan-Wedding-Invitation.jpg"><img loading="lazy" src={pic('invitation')} alt="Wedding invitation"/><span className="btn">Download</span></a></div>
      </section>

      <section id="rsvp"><h2>RSVP</h2><p className="sub">Your presence and your dua will make our day complete.</p><Rsvp/></section>
      <footer><p className="script">Prova &amp; Anan</p><p>03 . 01 . 2027, with love and gratitude</p></footer>
    </main>

    <dialog ref={dlg} onClose={() => setZoom(null)} onClick={e => e.target === dlg.current && setZoom(null)}
      onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
      {zoom !== null && <><img src={pic(gallery[zoom])} alt=""/><div><button onClick={() => move(-1)}>Previous</button><button onClick={() => setZoom(null)}>Close</button><button onClick={() => move(1)}>Next</button></div></>}
    </dialog>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
