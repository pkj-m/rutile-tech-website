import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

const WORD = "RUTILE";
const EMAIL = "hello@rutiletech.com";
const A = "/brogen/assets/";

// One different BroGen clip per letter (portrait clips suit portrait letterforms). `start` skips into a clip.
const CLIPS = [
  { src: `${A}i0021.mp4`, poster: `${A}i0021.jpg`, start: 0 },
  { src: `${A}i0042.mp4`, poster: `${A}i0042.jpg`, start: 0 },
  { src: `${A}i0011.mp4`, poster: `${A}i0011.jpg`, start: 0 },
  { src: `${A}i0031.mp4`, poster: `${A}i0031.jpg`, start: 0 },
  { src: `${A}i0056.mp4`, poster: `${A}i0056.jpg`, start: 0 },
  { src: `${A}i0079.mp4`, poster: `${A}i0079.jpg`, start: 0 },
];

type Box = { x: number; y: number; w: number; h: number };

const CAP = 0.727 * 400;   // Inter Tight's cap height is 0.727 em; the word is set at font-size 400
const LEADING = 0.16 * CAP; // gap between lines when the word is stacked

// The word is an SVG mask over the videos: a sheet in the page colour with the letters cut out. After the web font
// loads, each line and each glyph is measured so the sheet fits the word exactly and each video sits behind its
// letter. `lines` splits the word over several lines (on phones: RUT / ILE) at the same size; shorter lines are
// spaced out so every line spans the same width.
function VideoWord({ lines }: { lines: string[] }) {
  const measure = useRef<(SVGTextElement | null)[]>([]);
  const [view, setView] = useState<Box | null>(null);
  const [glyphs, setGlyphs] = useState<Box[]>([]);
  const [placed, setPlaced] = useState<string[] | null>(null); // per-line explicit glyph x positions
  const maskId = `rutile-cut-${useId().replace(/:/g, "")}`;
  const baseline = (i: number) => i * (CAP + LEADING);

  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      // Natural glyph positions (advance boxes) of each line.
      const natural = lines.map((line, li) => {
        const t = measure.current[li]!;
        const b = t.getBBox();
        return { left: b.x, right: b.x + b.width, xs: Array.from(line, (_, i) => t.getExtentOfChar(i).x) };
      });
      const left = Math.min(...natural.map((n) => n.left));
      const right = Math.max(...natural.map((n) => n.right));
      const out: Box[] = [], xLists: string[] = [];
      natural.forEach((n, li) => {
        // Spread the line's glyphs so it ends where the widest line ends.
        const extra = n.xs.length > 1 ? (right - n.right) / (n.xs.length - 1) : 0;
        const xs = n.xs.map((x, i) => x + i * extra);
        xLists.push(xs.map((x) => x.toFixed(2)).join(" "));
        // Each glyph's video runs from the middle of the gap before it to the middle of the gap after it.
        const edges = [n.left, ...xs.slice(1).map((x) => x - extra / 2), right];
        xs.forEach((_, i) => out.push({ x: edges[i], y: baseline(li) - CAP, w: edges[i + 1] - edges[i], h: CAP }));
      });
      // Height runs from the first line's cap height to the last line's baseline (getBBox adds ascent and descent).
      setView({ x: left, y: -CAP, w: right - left, h: baseline(lines.length - 1) + CAP });
      setGlyphs(out);
      setPlaced(xLists);
    };
    document.fonts.ready.then(fit);
    return () => { cancelled = true; };
  }, [lines]);

  const v = view ?? { x: 0, y: -CAP, w: 1200, h: CAP };
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  return (
    <div className={`word ${view ? "is-ready" : ""}`} style={{ aspectRatio: `${v.w} / ${v.h}` }}
      role="img" aria-label="Rutile, with BroGen videos playing inside the letters">
      {view && glyphs.map((g, i) => (
        <Clip key={i} clip={CLIPS[i % CLIPS.length]} index={i} style={{
          left: pct(g.x - v.x, v.w), width: pct(g.w, v.w), top: pct(g.y - v.y, v.h), height: pct(g.h, v.h) }} />
      ))}
      <svg viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={v.x} y={v.y} width={v.w} height={v.h}>
            <rect x={v.x} y={v.y} width={v.w} height={v.h} fill="#fff" />
            {lines.map((line, i) => <text key={i} className="word-glyphs" x={placed?.[i] ?? 0} y={baseline(i)} fill="#000">{line}</text>)}
          </mask>
        </defs>
        <rect className="word-sheet" x={v.x} y={v.y} width={v.w} height={v.h} mask={`url(#${maskId})`} />
        {lines.map((line, i) => (
          <text key={i} ref={(el) => { measure.current[i] = el; }} className="word-glyphs" x="0" y={baseline(i)} fill="transparent">{line}</text>
        ))}
      </svg>
    </div>
  );
}

const WIDE = [WORD];
const STACKED = [WORD.slice(0, 3), WORD.slice(3)];
const PHONE = "(max-width: 640px)";

// One line on wide screens; two (RUT / ILE) on phones, where one line would make the letters too small.
function Hero() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return <VideoWord key={phone ? "stacked" : "wide"} lines={phone ? STACKED : WIDE} />;
}

function Clip({ clip, index, style }: { clip: (typeof CLIPS)[number]; index: number; style: React.CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.pause(); return; }
    const go = () => { if (clip.start) v.currentTime = clip.start; v.play().catch(() => {}); };
    if (v.readyState >= 1) go(); else v.addEventListener("loadedmetadata", go, { once: true });
  }, [clip.start]);
  return (
    <video ref={ref} className="clip" style={{ ...style, animationDelay: `${120 + index * 70}ms` }}
      src={clip.src} poster={clip.poster} muted loop playsInline preload="auto" />
  );
}

const Index = () => (
  <div className="page">
    <header className="bar">
      <a className="brand" href="/">Rutile</a>
      <nav aria-label="Rutile">
        <a href="#apps">Apps</a>
        <a href={`mailto:${EMAIL}`} data-ph="contact_clicked" data-ph-where="nav">Contact</a>
      </nav>
    </header>

    <main>
      <h1 className="sr-only">Rutile, an app studio</h1>
      <Hero />

      <section className="intro">
        <div className="lede">
          <p className="headline">An app studio.</p>
          <p className="sub">We turn frontier AI into apps people actually open.</p>
        </div>

        <ol id="apps" className="apps" aria-label="Apps">
          <li>
            <a className="app" href="/brogen/" data-ph="app_opened" data-ph-app="brogen">
              <span className="num">01</span>
              <img className="icon" src={`${A}logo.png`} alt="" width="40" height="40" />
              <span className="name">BroGen</span>
              <span className="what">AI videos starring you</span>
              <span className="status">Live in beta <span className="arrow" aria-hidden="true">→</span></span>
              <video className="thumb" src={`${A}i0001.mp4`} poster={`${A}i0001.jpg`} muted loop autoPlay playsInline aria-hidden="true" />
            </a>
          </li>
        </ol>
      </section>
    </main>

    <footer className="foot">
      <p className="note">Rutile is the crystal behind titanium white, the base of most paintings.<br />We make the base for what you imagine.</p>
      <p className="legal">
        <a href={`mailto:${EMAIL}`} data-ph="contact_clicked" data-ph-where="footer">{EMAIL}</a><br />
        © {new Date().getFullYear()} Rutile Technologies, Inc.
      </p>
    </footer>
  </div>
);

export default Index;
