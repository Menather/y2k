// Dessins du lecteur, sur une grille de pixels.
const drawings = {
  previous: { width: 16, path: "M7 1h1v10H7v-1H6V9H5V8H3V7H1V5h2V4h2V3h1V2h1zM15 1h1v10h-1v-1h-1V9h-1V8h-2V7H9V5h2V4h2V3h1V2h1z" },
  play: { width: 12, path: "M2 0h2v1h2v1h2v1h2v1h1v1h1v2h-1v1h-1v1H8v1H6v1H4v1H2z" },
  pause: { width: 12, path: "M2 1h3v10H2zM7 1h3v10H7z" },
  stop: { width: 12, path: "M2 2h8v8H2z" },
  next: { width: 16, path: "M0 1h1v1h1v1h1v1h2v1h2v2H5v1H3v1H2v1H1v1H0zM8 1h1v1h1v1h1v1h2v1h2v2h-2v1h-2v1h-1v1H9v1H8z" },
  shuffle: { width: 16, path: "M0 2h4v1h1v1h1v1h1v1h1v1h1v1h1v1h2V7h1v1h1v1h1v1h1v1h-1v1h-1v-1h-2v-1H9v-1H8V8H7V7H6V6H5V5H4V4H0zM0 9h4V8h1V7h1v1H5v2H0zM8 5V4h1V3h3V1h1v1h1v1h1v1h-1v1h-1v1h-1V5h-2v1H9V5z" },
  repeat: { width: 16, path: "M3 2h7V0h1v1h1v1h1v1h-1v1h-1v1h-1V4H4v1H3v3H1V4h1V3h1zM13 4h2v4h-1v1h-1v1H6v2H5v-1H4v-1H3V9h1V8h1V7h1v1h6V7h1z" },
} as const;

export function Glyph({ name }: { name: keyof typeof drawings }) {
  const { width, path } = drawings[name];
  return (
    <svg className="icon" width={width * 1.5} height={18} viewBox={`0 0 ${width} 12`} shapeRendering="crispEdges" aria-hidden="true">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function SpeakerIcon() {
  return (
    <svg className="icon" width={28} height={24} viewBox="0 0 14 12" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#000" d="M0 3h3V2h1V1h1V0h2v12H5v-1H4v-1H3V9H0z" />
      <path fill="#ffff00" d="M1 4h3V3h1V2h1v8H5V9H4V8H1z" />
      <path fill="#808000" d="M1 7h3v1h1v1h1v1H5V9H4V8H1z" />
      <path fill="#000" d="M8 4h1v4H8zM10 2h1v1h1v2h1v2h-1v2h-1v1h-1V9h1V7h1V5h-1V3h-1z" />
    </svg>
  );
}

// Un chiffre d'horloge à quartz : sept traits, allumés ou non, dans l'ordre haut, haut-gauche, haut-droite, milieu, bas-gauche, bas-droite, bas.
const STROKES = ["M2 0h6l-1 2H3z", "M0 2l2 1v5l-2 1z", "M10 2v7l-2-1V3z", "M2 9h6v2H2z", "M0 11l2 1v5l-2 1z", "M10 11v7l-2-1v-5z", "M3 18h4l1 2H2z"];
const LIT = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];

export function Digits({ time }: { time: string }) {
  return (
    <svg className="amp-digits" width={14 * time.length * 1.3 - 14} height={28} viewBox={`0 0 ${time.length * 14 - 11} 20`} aria-hidden="true">
      {[...time].map((character, index) => (
        <g key={index} transform={`translate(${index * 14 - (index > 2 ? 7 : 0)})`}>
          {character === ":"
            ? <path d="M0 5h2v3H0zM0 13h2v3H0z" />
            : STROKES.map((stroke, at) => <path key={stroke} d={stroke} opacity={LIT[Number(character)]![at] === "1" ? 1 : 0.12} />)}
        </g>
      ))}
    </svg>
  );
}
