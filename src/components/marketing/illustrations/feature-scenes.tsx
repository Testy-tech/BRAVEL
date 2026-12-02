/**
 * Six 4:3 feature illustrations for the "What you can do" section.
 * Flat collage style: bold fills, 3px ink outlines, a little offset shadow.
 * Purely decorative (aria-hidden); the text beside them carries the meaning.
 */

const INK = "#151515";
const PAPER = "#f6f5f1";
const PAPER_DEEP = "#ecebe5";
const COBALT = "#2a35ff";
const LIME = "#d4f25a";
const CORAL = "#ff5b3a";
const LILAC = "#b9a8f4";
const COURT = "#0f5a3d";
const SUN = "#ffc83d";
const BLUSH = "#ffc2c7";
const INDIGO = "#1f2b6b";

type SceneProps = { className?: string };

function Frame({ children, bg, className }: { children: React.ReactNode; bg: string; className?: string }) {
  return (
    <svg viewBox="0 0 800 600" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="800" height="600" fill={bg} />
      <g strokeLinejoin="round" strokeLinecap="round">{children}</g>
    </svg>
  );
}

/** Lines of "text" inside a card. */
function Lines({ x, y, widths, gap = 22, color = INK, h = 9 }: { x: number; y: number; widths: number[]; gap?: number; color?: string; h?: number }) {
  return (
    <g fill={color}>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w} height={h} rx={h / 2} />
      ))}
    </g>
  );
}

export function AskScene({ className }: SceneProps) {
  return (
    <Frame bg={COURT} className={className}>
      {/* table cloth fold */}
      <path d="M0 430 C 200 400, 520 470, 800 420 L800 600 L0 600Z" fill="#0b4a32" />
      {/* lamp */}
      <path d="M612 40 h110 l40 120 h-190z" fill={CORAL} stroke={INK} strokeWidth="3" />
      <path d="M667 160 v150" stroke={INK} strokeWidth="6" />
      <ellipse cx="667" cy="318" rx="60" ry="16" fill={SUN} stroke={INK} strokeWidth="3" />
      {/* question bubble */}
      <g transform="translate(110 90) rotate(-4)">
        <rect x="10" y="10" width="360" height="200" rx="28" fill={INK} />
        <rect width="360" height="200" rx="28" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M60 196 l-20 56 l70 -56" fill={PAPER} stroke={INK} strokeWidth="3" />
        <Lines x={36} y={44} widths={[250, 288, 190]} gap={30} h={12} />
        <circle cx="306" cy="152" r="30" fill={COBALT} stroke={INK} strokeWidth="3" />
        <text x="306" y="166" textAnchor="middle" fontSize="40" fontWeight="500" fill={PAPER} fontFamily="var(--font-sans)">
          ?
        </text>
      </g>
      {/* answer bubble */}
      <g transform="translate(330 300) rotate(3)">
        <rect x="10" y="10" width="380" height="220" rx="28" fill={INK} />
        <rect width="380" height="220" rx="28" fill={LIME} stroke={INK} strokeWidth="3" />
        <path d="M330 216 l26 50 l-76 -50" fill={LIME} stroke={INK} strokeWidth="3" />
        <Lines x={34} y={42} widths={[300, 260, 312, 180]} gap={28} h={11} />
        {/* citation chips */}
        <rect x="34" y="160" width="92" height="34" rx="17" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="80" y="183" textAnchor="middle" fontSize="18" fill={INK} fontFamily="var(--font-sans)">§ Statute</text>
        <rect x="136" y="160" width="110" height="34" rx="17" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="191" y="183" textAnchor="middle" fontSize="18" fill={INK} fontFamily="var(--font-sans)">Judgment</text>
      </g>
      {/* cup */}
      <path d="M90 420 h80 l-10 110 h-60z" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M170 450 c30 0 30 50 -6 50" fill="none" stroke={INK} strokeWidth="3" />
      <ellipse cx="130" cy="420" rx="40" ry="10" fill="#8a5a3c" stroke={INK} strokeWidth="3" />
      {/* sparkles */}
      <path d="M560 70 l8 22 22 8 -22 8 -8 22 -8 -22 -22 -8 22 -8z" fill={SUN} stroke={INK} strokeWidth="2.5" />
      <path d="M60 60 l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5z" fill={LIME} stroke={INK} strokeWidth="2.5" />
    </Frame>
  );
}

function ProfileCard({ x, y, r, accent, tick }: { x: number; y: number; r: number; accent: string; tick?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="10" y="12" width="250" height="330" rx="22" fill={INK} />
      <rect width="250" height="330" rx="22" fill={PAPER} stroke={INK} strokeWidth="3" />
      <rect x="18" y="18" width="214" height="150" rx="14" fill={accent} stroke={INK} strokeWidth="3" />
      <circle cx="125" cy="78" r="34" fill={SUN} stroke={INK} strokeWidth="3" />
      <path d="M62 168 c6-44 30-58 63-58 s57 14 63 58" fill={INDIGO} stroke={INK} strokeWidth="3" />
      <Lines x={22} y={190} widths={[150, 110]} gap={24} h={12} />
      <rect x="22" y="250" width="80" height="28" rx="14" fill={LIME} stroke={INK} strokeWidth="2.5" />
      <rect x="110" y="250" width="96" height="28" rx="14" fill={BLUSH} stroke={INK} strokeWidth="2.5" />
      <rect x="22" y="290" width="206" height="26" rx="8" fill={INK} />
      {tick ? (
        <g transform="translate(200 20)">
          <path d="M30 0 l9 7 11-1 3 11 8 8-5 10 2 11-11 3-6 9-11-4-11 4-6-9-11-3 2-11-5-10 8-8 3-11 11 1z" fill={LIME} stroke={INK} strokeWidth="3" />
          <path d="m19 31 8 8 15-16" fill="none" stroke={INK} strokeWidth="4" />
        </g>
      ) : null}
    </g>
  );
}

export function FindLawyerScene({ className }: SceneProps) {
  return (
    <Frame bg={LILAC} className={className}>
      <circle cx="660" cy="120" r="150" fill="#a693ee" />
      <circle cx="120" cy="520" r="120" fill="#a693ee" />
      <ProfileCard x={120} y={170} r={-10} accent={CORAL} />
      <ProfileCard x={480} y={150} r={9} accent={COURT} />
      <ProfileCard x={290} y={120} r={-1} accent={COBALT} tick />
      {/* cursor */}
      <g transform="translate(520 420) rotate(-8)">
        <path d="M0 0 l0 70 l18 -16 l14 32 l14 -6 l-14 -32 l24 -2z" fill={PAPER} stroke={INK} strokeWidth="3.5" />
      </g>
    </Frame>
  );
}

export function ResearchScene({ className }: SceneProps) {
  return (
    <Frame bg={COBALT} className={className}>
      <g opacity="0.25" stroke={PAPER} strokeWidth="2">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M0 ${40 + i * 50} H800`} />
        ))}
      </g>
      {/* open book */}
      <g transform="translate(110 150)">
        <path d="M10 30 q140 -40 280 0 v330 q-140 -40 -280 0z" fill={INK} transform="translate(10 10)" />
        <path d="M290 30 q140 -40 280 0 v330 q-140 -40 -280 0z" fill={INK} transform="translate(10 10)" />
        <path d="M10 30 q140 -40 280 0 v330 q-140 -40 -280 0z" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M290 30 q140 -40 280 0 v330 q-140 -40 -280 0z" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="60" y="96" fontSize="44" fill={INK} fontFamily="var(--font-sans)">§</text>
        <Lines x={100} y={70} widths={[150, 120]} gap={22} h={10} />
        <rect x="50" y="138" width="214" height="34" rx="6" fill={LIME} />
        <Lines x={56} y={150} widths={[200]} h={10} />
        <Lines x={56} y={196} widths={[200, 180, 196, 150, 190]} gap={26} h={10} />
        <Lines x={330} y={70} widths={[200, 180, 210, 120]} gap={26} h={10} />
        <rect x="324" y="186" width="214" height="34" rx="6" fill={BLUSH} />
        <Lines x={330} y={198} widths={[196]} h={10} />
        <Lines x={330} y={246} widths={[208, 170, 200]} gap={26} h={10} />
      </g>
      {/* citation tags */}
      <g transform="translate(560 70) rotate(8)">
        <rect width="150" height="56" rx="12" fill={SUN} stroke={INK} strokeWidth="3" />
        <text x="75" y="37" textAnchor="middle" fontSize="24" fill={INK} fontFamily="var(--font-sans)">[1] Statute</text>
      </g>
      <g transform="translate(60 70) rotate(-7)">
        <rect width="170" height="56" rx="12" fill={CORAL} stroke={INK} strokeWidth="3" />
        <text x="85" y="37" textAnchor="middle" fontSize="24" fill={INK} fontFamily="var(--font-sans)">[2] Judgment</text>
      </g>
      {/* magnifier */}
      <g transform="translate(560 360)">
        <path d="M120 120 l70 70" stroke={INK} strokeWidth="26" />
        <path d="M120 120 l70 70" stroke={SUN} strokeWidth="14" />
        <circle cx="70" cy="70" r="80" fill={PAPER} fillOpacity="0.55" stroke={INK} strokeWidth="10" />
        <path d="M30 48 q20 -26 50 -24" fill="none" stroke={PAPER} strokeWidth="8" />
      </g>
    </Frame>
  );
}

export function DraftScene({ className }: SceneProps) {
  return (
    <Frame bg={SUN} className={className}>
      <path d="M0 0 L800 0 L800 140 C 600 220, 300 60, 0 160Z" fill="#ffb81f" />
      {/* paper */}
      <g transform="translate(200 70) rotate(-5)">
        <path d="M12 12 h300 l70 70 v400 h-370z" fill={INK} />
        <path d="M0 0 h300 l70 70 v400 h-370z" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M300 0 v70 h70" fill={PAPER_DEEP} stroke={INK} strokeWidth="3" />
        <Lines x={40} y={50} widths={[180]} h={16} />
        <Lines x={40} y={100} widths={[280, 250, 290, 210]} gap={26} h={10} />
        <Lines x={40} y={230} widths={[120]} h={14} color={COBALT} />
        <Lines x={40} y={266} widths={[270, 290, 230, 260, 160]} gap={26} h={10} />
        <path d="M40 440 c30 -30 50 20 80 -6 s40 -20 70 4" fill="none" stroke={COBALT} strokeWidth="4" />
      </g>
      {/* stamp */}
      <g transform="translate(470 340) rotate(14)">
        <circle r="78" fill="none" stroke={CORAL} strokeWidth="8" />
        <circle r="62" fill="none" stroke={CORAL} strokeWidth="3" />
        <text y="12" textAnchor="middle" fontSize="34" fontWeight="500" fill={CORAL} fontFamily="var(--font-sans)" letterSpacing="2">
          DRAFT
        </text>
      </g>
      {/* pen */}
      <g transform="translate(560 80) rotate(38)">
        <rect x="-18" y="0" width="36" height="250" rx="10" fill={INDIGO} stroke={INK} strokeWidth="3" />
        <rect x="-18" y="40" width="36" height="20" fill={SUN} stroke={INK} strokeWidth="3" />
        <path d="M-18 250 l18 70 l18 -70z" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M0 270 v30" stroke={INK} strokeWidth="3" />
      </g>
    </Frame>
  );
}


export function ConsentScene({ className }: SceneProps) {
  return (
    <Frame bg={BLUSH} className={className}>
      <path d="M0 600 L0 380 C 200 320, 600 460, 800 360 L800 600Z" fill="#ffadb4" />
      {/* client window */}
      <g transform="translate(70 120)">
        <rect x="10" y="10" width="250" height="280" rx="20" fill={INK} />
        <rect width="250" height="280" rx="20" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M0 50 h250" stroke={INK} strokeWidth="3" />
        <circle cx="26" cy="25" r="7" fill={CORAL} />
        <circle cx="48" cy="25" r="7" fill={SUN} />
        <circle cx="125" cy="120" r="38" fill={LILAC} stroke={INK} strokeWidth="3" />
        <Lines x={45} y={180} widths={[160, 120]} gap={26} h={12} />
        <text x="125" y="258" textAnchor="middle" fontSize="22" fill={INK} fontFamily="var(--font-sans)">You</text>
      </g>
      {/* lawyer window */}
      <g transform="translate(480 120)">
        <rect x="10" y="10" width="250" height="280" rx="20" fill={INK} />
        <rect width="250" height="280" rx="20" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="M0 50 h250" stroke={INK} strokeWidth="3" />
        <circle cx="26" cy="25" r="7" fill={CORAL} />
        <circle cx="48" cy="25" r="7" fill={SUN} />
        <circle cx="125" cy="120" r="38" fill={COURT} stroke={INK} strokeWidth="3" />
        <Lines x={45} y={180} widths={[160, 120]} gap={26} h={12} />
        <text x="125" y="258" textAnchor="middle" fontSize="22" fill={INK} fontFamily="var(--font-sans)">Your lawyer</text>
      </g>
      {/* connection */}
      <path d="M330 260 C 380 200, 420 200, 470 260" fill="none" stroke={INK} strokeWidth="4" strokeDasharray="10 12" />
      {/* toggle */}
      <g transform="translate(330 380)">
        <rect x="6" y="8" width="140" height="70" rx="35" fill={INK} />
        <rect width="140" height="70" rx="35" fill={LIME} stroke={INK} strokeWidth="3" />
        <circle cx="105" cy="35" r="26" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d="m94 35 8 8 14-15" fill="none" stroke={INK} strokeWidth="4" />
      </g>
      <text x="400" y="500" textAnchor="middle" fontSize="26" fill={INK} fontFamily="var(--font-sans)">
        Share only when you say so
      </text>
      {/* lock */}
      <g transform="translate(366 140)">
        <path d="M14 40 v-14 a20 20 0 0 1 40 0 v14" fill="none" stroke={INK} strokeWidth="6" />
        <rect x="0" y="38" width="68" height="54" rx="10" fill={COBALT} stroke={INK} strokeWidth="3" />
        <circle cx="34" cy="62" r="7" fill={PAPER} />
      </g>
    </Frame>
  );
}

export function JurisdictionScene({ className }: SceneProps) {
  const dots: React.ReactNode[] = [];
  for (let y = 0; y < 15; y++) {
    for (let x = 0; x < 20; x++) {
      dots.push(<circle key={`${x}-${y}`} cx={30 + x * 40} cy={30 + y * 40} r="4" fill={COURT} opacity="0.35" />);
    }
  }
  return (
    <Frame bg={LIME} className={className}>
      {dots}
      {/* lagoon */}
      <path
        d="M-10 380 C 120 330, 220 420, 360 380 S 600 300, 810 360 L810 470 C 640 420, 520 500, 360 470 S 120 450, -10 480Z"
        fill={COBALT}
        stroke={INK}
        strokeWidth="3"
      />
      <path d="M40 420 c40 -14 80 14 120 0 M420 420 c40 -14 80 14 120 0" fill="none" stroke={PAPER} strokeWidth="4" />
      {/* land blocks */}
      <path d="M140 140 l150 -30 l60 110 l-170 40z" fill={SUN} stroke={INK} strokeWidth="3" />
      <path d="M420 120 l170 20 l-20 130 l-170 -10z" fill={CORAL} stroke={INK} strokeWidth="3" />
      {/* pulse rings + pin */}
      <circle cx="400" cy="300" r="120" fill="none" stroke={INK} strokeWidth="2" opacity="0.35" />
      <circle cx="400" cy="300" r="80" fill="none" stroke={INK} strokeWidth="2" opacity="0.55" />
      <g transform="translate(400 300)">
        <path d="M0 0 C -50 -60, -60 -90, -60 -120 a60 60 0 0 1 120 0 c0 30 -10 60 -60 120z" fill={INK} transform="translate(8 8)" />
        <path d="M0 0 C -50 -60, -60 -90, -60 -120 a60 60 0 0 1 120 0 c0 30 -10 60 -60 120z" fill={CORAL} stroke={INK} strokeWidth="4" />
        <circle cy="-120" r="24" fill={PAPER} stroke={INK} strokeWidth="4" />
      </g>
      {/* selector card */}
      <g transform="translate(400 470)">
        <rect x="8" y="8" width="350" height="80" rx="16" fill={INK} />
        <rect width="350" height="80" rx="16" fill={PAPER} stroke={INK} strokeWidth="3" />
        <text x="24" y="50" fontSize="26" fill={INK} fontFamily="var(--font-sans)">Nigeria · Lagos State</text>
        <path d="m312 36 8 8 8 -8" fill="none" stroke={INK} strokeWidth="3" />
      </g>
    </Frame>
  );
}
