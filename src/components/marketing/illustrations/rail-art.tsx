/**
 * Tall art tiles for the right-hand rail, plus three portrait illustrations for the toolkit
 * cards. Patterns borrow from adire (Yoruba indigo resist-dyed cloth): circles, ladders,
 * zigzags and spirals. All decorative.
 */

const INK = "#151515";
const PAPER = "#f6f5f1";
const COBALT = "#2a35ff";
const LIME = "#d4f25a";
const CORAL = "#ff5b3a";
const LILAC = "#b9a8f4";
const COURT = "#0f5a3d";
const SUN = "#ffc83d";
const BLUSH = "#ffc2c7";
const INDIGO = "#1f2b6b";

type ArtProps = { className?: string };

function Tile({ children, h, className }: { children: React.ReactNode; h: number; className?: string }) {
  return (
    <svg viewBox={`0 0 120 ${h}`} className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {children}
    </svg>
  );
}

/** Red and green geometric repeat on a fine grid. */
export function GeoTile({ className }: ArtProps) {
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = c * 40;
      const y = r * 34;
      cells.push(
        <g key={`${r}-${c}`}>
          <rect x={x} y={y + 14} width="40" height="16" fill={CORAL} />
          <circle cx={x + 20} cy={y + 14} r="12" fill={COURT} />
          <path d={`M${x + 28} ${y + 4} l12 14 h-12z`} fill={INK} />
        </g>,
      );
    }
  }
  return (
    <Tile h={104} className={className}>
      <rect width="120" height="104" fill={PAPER} />
      <g stroke="#d9d8d2" strokeWidth="0.5">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={`v${i}`} d={`M${i * 10} 0V104`} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <path key={`h${i}`} d={`M0 ${i * 10}H120`} />
        ))}
      </g>
      {cells}
    </Tile>
  );
}

/** Lilac cartoon swirl with ink outlines. */
export function SwirlTile({ className }: ArtProps) {
  return (
    <Tile h={220} className={className}>
      <rect width="120" height="220" fill={LILAC} />
      <g fill={PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M-10 190 C 10 140, 60 160, 60 120 S 20 70, 50 40 S 120 30, 110 80 S 70 110, 90 140 S 140 180, 130 230 L -10 230Z" />
        <path d="M58 64 c10-14 34-10 34 8 s-22 22-28 8" fill={LILAC} />
        <path d="M20 160 c-6-18 20-30 30-14" fill="none" />
        <circle cx="96" cy="190" r="10" fill={LILAC} />
        <path d="M76 100 c8 6 20 4 24-6" fill="none" />
      </g>
      <g fill="#8f7ae6">
        <path d="M66 46 c14-8 30 0 30 14 c-8-6-20-8-30-14z" />
        <path d="M0 200 c20-20 44-12 56-30 c-6 20-30 30-56 30z" />
      </g>
    </Tile>
  );
}

/** Adire indigo cloth: circles, ladders and zigzags. */
export function AdireTile({ className }: ArtProps) {
  return (
    <Tile h={220} className={className}>
      <rect width="120" height="220" fill={INDIGO} />
      <g fill="none" stroke="#c9d3ff" strokeWidth="2.5">
        {[30, 90].map((cx) =>
          [32, 112, 192].map((cy) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="20" />
              <circle cx={cx} cy={cy} r="12" />
              <circle cx={cx} cy={cy} r="3" fill="#c9d3ff" />
            </g>
          )),
        )}
        <path d="M0 72 l10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10" />
        <path d="M0 152 l10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10" />
        <path d="M60 0 V220" strokeDasharray="4 6" />
      </g>
    </Tile>
  );
}

/** Lime collage of tilted pages and seals. */
export function CollageTile({ className }: ArtProps) {
  return (
    <Tile h={220} className={className}>
      <rect width="120" height="220" fill="#43e04a" />
      <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
        <g transform="translate(10 20) rotate(-12)">
          <rect width="70" height="90" fill={PAPER} />
          <rect x="8" y="10" width="40" height="5" fill={INK} stroke="none" />
          <rect x="8" y="22" width="54" height="3" fill={INK} stroke="none" />
          <rect x="8" y="30" width="48" height="3" fill={INK} stroke="none" />
          <rect x="8" y="44" width="54" height="34" fill={SUN} />
        </g>
        <g transform="translate(50 90) rotate(10)">
          <rect width="70" height="90" fill={PAPER} />
          <circle cx="35" cy="34" r="20" fill={CORAL} />
          <path d="M25 34 l7 7 13-14" fill="none" stroke={PAPER} strokeWidth="4" />
          <rect x="10" y="64" width="50" height="4" fill={INK} stroke="none" />
          <rect x="10" y="74" width="36" height="4" fill={INK} stroke="none" />
        </g>
        <g transform="translate(-6 150) rotate(-6)">
          <rect width="64" height="60" fill={BLUSH} />
          <text x="32" y="44" textAnchor="middle" fontSize="38" fill={INK} stroke="none" fontFamily="var(--font-sans)">
            §
          </text>
        </g>
      </g>
    </Tile>
  );
}

/** Cone (pen nib) on a pale ground with a coral flower. */
export function NibTile({ className }: ArtProps) {
  return (
    <Tile h={160} className={className}>
      <rect width="120" height="160" fill="#eef4cf" />
      <path d="M22 0 h76 l-38 150z" fill="#4d5a52" />
      <path d="M60 0 v80" stroke="#8fa197" strokeWidth="2" />
      <circle cx="60" cy="84" r="5" fill="#eef4cf" />
      <g transform="translate(60 132)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} rx="7" ry="13" cy="-12" fill={BLUSH} transform={`rotate(${a})`} />
        ))}
        <circle r="5" fill={SUN} />
      </g>
    </Tile>
  );
}

/** Cobalt tile with a gavel. */
export function GavelTile({ className }: ArtProps) {
  return (
    <Tile h={180} className={className}>
      <rect width="120" height="180" fill={COBALT} />
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <g transform="translate(60 76) rotate(-35)">
          <rect x="-34" y="-16" width="68" height="32" rx="6" fill={SUN} />
          <rect x="-40" y="-20" width="10" height="40" rx="3" fill={CORAL} />
          <rect x="30" y="-20" width="10" height="40" rx="3" fill={CORAL} />
          <rect x="-5" y="16" width="10" height="70" rx="4" fill={PAPER} />
        </g>
        <rect x="18" y="140" width="84" height="18" rx="4" fill={LIME} />
      </g>
    </Tile>
  );
}

export const railTiles = [GeoTile, SwirlTile, CollageTile, AdireTile, GavelTile, NibTile] as const;

/* -------------------------------------------------------------------------- */
/* Toolkit portraits (4:5)                                                    */
/* -------------------------------------------------------------------------- */

function Portrait({ children, bg, className }: { children: React.ReactNode; bg: string; className?: string }) {
  return (
    <svg viewBox="0 0 400 500" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="500" fill={bg} />
      <g strokeLinejoin="round" strokeLinecap="round">{children}</g>
    </svg>
  );
}

export function VerifiedPortrait({ className }: ArtProps) {
  const points = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 === 0 ? 130 : 112;
    // Rounded: server (Node) and browser trig can differ in the last digit and break hydration.
    return `${(200 + Math.cos(a) * r).toFixed(2)},${(230 + Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
  return (
    <Portrait bg={COURT} className={className}>
      <g stroke="#1a7350" strokeWidth="14">
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M-40 ${i * 60} L440 ${i * 60 - 120}`} />
        ))}
      </g>
      <path d="M150 330 l-40 150 l50 -30 l30 50 l20 -170z" fill={CORAL} stroke={INK} strokeWidth="4" />
      <path d="M250 330 l40 150 l-50 -30 l-30 50 l-20 -170z" fill={SUN} stroke={INK} strokeWidth="4" />
      <polygon points={points} fill={INK} transform="translate(8 8)" />
      <polygon points={points} fill={LIME} stroke={INK} strokeWidth="4" />
      <circle cx="200" cy="230" r="80" fill={PAPER} stroke={INK} strokeWidth="4" />
      <path d="m160 232 28 28 54 -58" fill="none" stroke={INK} strokeWidth="14" />
    </Portrait>
  );
}

export function SourcesPortrait({ className }: ArtProps) {
  const books = [
    { y: 380, w: 300, c: CORAL },
    { y: 330, w: 270, c: COBALT },
    { y: 280, w: 310, c: SUN },
    { y: 230, w: 250, c: LILAC },
    { y: 180, w: 290, c: COURT },
  ];
  return (
    <Portrait bg={BLUSH} className={className}>
      <rect y="430" width="400" height="70" fill="#ffadb4" />
      {books.map(({ y, w, c }, i) => (
        <g key={y} transform={`translate(${200 - w / 2 + (i % 2 === 0 ? -8 : 10)} ${y})`}>
          <rect x="6" y="6" width={w} height="50" rx="6" fill={INK} />
          <rect width={w} height="50" rx="6" fill={c} stroke={INK} strokeWidth="4" />
          <rect x="20" y="18" width={w * 0.4} height="14" rx="7" fill={PAPER} opacity="0.9" />
          <rect x={w - 60} y="0" width="18" height="50" fill={PAPER} opacity="0.6" />
        </g>
      ))}
      {/* bookmark ribbons */}
      <path d="M250 180 v-80 l14 14 14 -14 v80" fill={CORAL} stroke={INK} strokeWidth="4" />
      <path d="M120 230 v-60 l12 12 12 -12 v60" fill={LIME} stroke={INK} strokeWidth="4" />
      {/* label */}
      <g transform="translate(60 60) rotate(-6)">
        <rect width="150" height="54" rx="27" fill={PAPER} stroke={INK} strokeWidth="4" />
        <text x="75" y="35" textAnchor="middle" fontSize="22" fill={INK} fontFamily="var(--font-sans)">
          Source ↗
        </text>
      </g>
    </Portrait>
  );
}

export function PrivacyPortrait({ className }: ArtProps) {
  return (
    <Portrait bg={INDIGO} className={className}>
      <g fill="none" stroke="#3b4ba0" strokeWidth="3">
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx="200" cy="250" r={60 + i * 40} />
        ))}
      </g>
      <path d="M200 70 l120 46 v100 c0 90 -54 150 -120 176 c-66 -26 -120 -86 -120 -176 v-100z" fill={INK} transform="translate(10 10)" />
      <path d="M200 70 l120 46 v100 c0 90 -54 150 -120 176 c-66 -26 -120 -86 -120 -176 v-100z" fill={LIME} stroke={INK} strokeWidth="4" />
      <path d="M200 106 l88 34 v76 c0 68 -40 114 -88 134 c-48 -20 -88 -66 -88 -134 v-76z" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="8 8" />
      <circle cx="200" cy="220" r="26" fill={INK} />
      <path d="M188 236 h24 l8 60 h-40z" fill={INK} />
    </Portrait>
  );
}
