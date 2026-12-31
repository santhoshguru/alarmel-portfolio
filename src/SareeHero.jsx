// ============================================================
// SareeHero.jsx — "Six yards of story"
// The hero, the player band, and a saree with one woven pattern per
// recording. Every pattern is the real loudness of that recording
// (src/weave.json, measured by scripts/build-manifest.mjs).
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react';
import { TRACKS, picksFor } from './data.jsx';

// [ground, thread, shadow thread]
const BLUE = ['#0A4BA8', '#FFD567', '#1E73E0'], CRIMSON = ['#A5143F', '#FFD567', '#CC2F5E'], NAVY = ['#083A85', '#FFFFFF', '#1E73E0'];
const ROSE = ['#0A4BA8', '#FF8FB0', '#A5143F'], TEAL = ['#0B7F9C', '#FFD567', '#0A5F78'], GOLD = ['#E9B949', '#A5143F', '#F7D98A'];
const LOOMS = [BLUE, CRIMSON, BLUE, NAVY, ROSE, BLUE, TEAL, GOLD, BLUE, CRIMSON, NAVY, BLUE, ROSE, TEAL];

// 120 measured picks -> 40 rows of a mirrored, stepped motif.
function motif(track) {
  const p = picksFor(track), w = [];
  for (let k = 0; k < 40; k++) w.push(Math.max(1, Math.round(((p[k * 3] + p[k * 3 + 1] + p[k * 3 + 2]) / 3) * 15)) * 1.9);
  const row = (k, x) => `M${(30 - x).toFixed(1)} ${k * 6}h${(2 * x).toFixed(1)}v6.2h${(-2 * x).toFixed(1)}Z`;
  return {
    thread: w.map((x, k) => row(k, x)).join(''),
    shadow: w.map((x, k) => row(k, Math.min(30, Math.max(x, w[k - 1] || 0, w[k + 1] || 0) + 3.8))).join(''),
  };
}

const band = (track) => picksFor(track).map((x, k) => {
  const h = Math.max(1, Math.round(x * 10)) * 4;
  return `M${k * 8} ${40 - h}h7v${2 * h}h-7Z`;
}).join('');

const FIRST = Math.max(0, TRACKS.findIndex(t => t.id === 'story_kadal'));

function SareeHero() {
  const rootRef = useRef(null), audioRef = useRef(null), loaded = useRef(-1);
  const [i, setI] = useState(FIRST);
  const [on, setOn] = useState(false);
  const track = TRACKS[i];
  const motifs = useMemo(() => TRACKS.map(motif), []);
  const line = useMemo(() => band(track), [track]);

  const toggle = (n) => {
    const audio = audioRef.current;
    if (n === i && on) { audio.pause(); return; }
    if (loaded.current !== n) {
      loaded.current = n;
      audio.src = TRACKS[n].audioUrl;
      rootRef.current.style.setProperty('--p', 0);
      setI(n);
    }
    audio.play().catch(() => {}); // the element's own events keep `on` honest
  };

  // While a recording plays, the shuttle runs along the band and rides the voice.
  useEffect(() => {
    if (!on) return;
    const root = rootRef.current, audio = audioRef.current, p = picksFor(track);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf, voice = null, v = 0, live = true;
    import('./voice.json').then(m => { if (live) voice = m.default[track.id]; }).catch(() => {});
    const tick = () => {
      const at = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
      const now = voice ? parseInt(voice[Math.floor(audio.currentTime * 8)] || '0', 36) / 35 : p[Math.min(119, Math.floor(at * 120))];
      v += (now - v) * 0.3;
      root.style.setProperty('--p', at.toFixed(4));
      root.style.setProperty('--v', still ? 0.4 : v.toFixed(3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { live = false; cancelAnimationFrame(raf); root.style.setProperty('--v', 0.4); };
  }, [on, track]);

  return (
    <section id="top" ref={rootRef} aria-labelledby="hero-heading" className="on-silk silk">
      <audio ref={audioRef} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} />

      <div className="saree-hero">
        <div className="saree-words">
          <h1 id="hero-heading">
            <span className="display">Six yards of story</span>{' '}
            <span className="saree-who">Alarmel Mangai, Tamil voice artist and audiobook narrator in Chennai</span>
          </h1>
          <p>Every pattern on this saree is woven from the sound of my voice. Touch one to hear the story in it.</p>
        </div>
        <img
          src="assets/alarmel-cutout.webp"
          srcSet="assets/alarmel-cutout-680.webp 680w, assets/alarmel-cutout.webp 900w"
          sizes="(max-width: 760px) calc(100vw - 36px), min(42vw, 640px)"
          alt="Alarmel Mangai, Tamil voice artist and audiobook narrator, smiling in a blue silk saree with a gold border"
          width="900" height="883" loading="eager" fetchpriority="high"
        />
      </div>

      <div className="saree-band" role="group" aria-label="Now playing">
        <button type="button" className="saree-play" onClick={() => toggle(i)} aria-label={`${on ? 'Pause' : 'Play'} ${track.title}`}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={on ? 'M6 4H10V20H6ZM14 4H18V20H14Z' : 'M7 4L20 12L7 20Z'} fill="#5A0A24" /></svg>
        </button>
        <div className="saree-title">
          <div className="display">{track.title}</div>
          <div>{track.category}</div>
        </div>
        <div className="saree-line" aria-hidden="true">
          <svg viewBox="0 0 959 80" preserveAspectRatio="none"><path d={line} fill="#D85B7C" /></svg>
          <svg viewBox="0 0 959 80" preserveAspectRatio="none" className="played"><path d={line} fill="#FFD567" /></svg>
          <div className="shuttle" />
        </div>
      </div>

      <div className="saree-weave" role="group" aria-label={`All ${TRACKS.length} recordings`}>
        {TRACKS.map((t, n) => {
          const live = on && n === i, [ground, thread, shadow] = live ? ['#FFFFFF', '#A5143F', '#F3C2D0'] : LOOMS[n % LOOMS.length];
          return (
            <button key={t.id} type="button" className="silk" onClick={() => toggle(n)} aria-pressed={live} aria-label={`${t.title}, ${t.category}`} title={t.title} style={{ backgroundColor: ground }}>
              <svg viewBox="0 0 60 240" preserveAspectRatio="none" aria-hidden="true">
                <path d={motifs[n].shadow} fill={shadow} />
                <path d={motifs[n].thread} fill={thread} />
              </svg>
            </button>
          );
        })}
      </div>
      <div className="zari" aria-hidden="true" />
    </section>
  );
}

export default SareeHero;
