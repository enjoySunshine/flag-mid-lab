import {writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {forceCenter, forceLink, forceSimulation} from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));

// The exact manual six-tick setup from the prompt.
const nodes = [
  {x: 0, y: 0},
  {x: 48, y: 36}
];

const simulation = forceSimulation(nodes)
  .stop()
  .force(
    "rope",
    forceLink([{source: 0, target: 1}])
      .distance(20)
      .strength(1)
  )
  .force("flag", forceCenter(8, 30).strength(0.35));

for (let tick = 0; tick < 6; ++tick) simulation.tick();

const [left, right] = nodes;
const midpoint = {
  x: (left.x + right.x) / 2,
  y: (left.y + right.y) / 2
};
const flag = {x: 8, y: 30};
const starts = [{x: 0, y: 0}, {x: 48, y: 36}];
const ropeLength = Math.hypot(right.x - left.x, right.y - left.y);
const flagGap = Math.hypot(midpoint.x - flag.x, midpoint.y - flag.y);

// Equal data scales on both axes: one coordinate unit is 26 SVG pixels.
const W = 1500;
const H = 1080;
const S = 26;
const X = (x) => 150 + S * x;
const Y = (y) => 980 - S * y;
const p = (point) => ({x: X(point.x), y: Y(point.y)});

const fmt = (n) => n.toFixed(4);
const escapeXml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}[c]));

const tickXs = [0, 6, 12, 18, 24, 30, 36, 42, 48];
const tickYs = [0, 6, 12, 18, 24, 30, 36];

function coordinateLayer() {
  let grid = "";
  for (const x of tickXs) {
    grid += `  <line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(36)}" class="grid"/>\n`;
  }
  for (const y of tickYs) {
    grid += `  <line x1="${X(0)}" y1="${Y(y)}" x2="${X(48)}" y2="${Y(y)}" class="grid"/>\n`;
  }

  let labels = "";
  for (const x of tickXs) {
    labels += `  <text x="${X(x)}" y="1022" class="tick" text-anchor="middle">${x}</text>\n`;
  }
  for (const y of tickYs) {
    labels += `  <text x="128" y="${Y(y) + 6}" class="tick" text-anchor="end">${y}</text>\n`;
  }

  return `  ${grid}
  <line x1="${X(0)}" y1="${Y(0)}" x2="${X(0)}" y2="${Y(36)}" class="axis"/>
  <line x1="${X(0)}" y1="${Y(0)}" x2="${X(48)}" y2="${Y(0)}" class="axis"/>
  ${labels}
  <text x="1432" y="1022" class="axis-name">x</text>
  <text x="112" y="34" class="axis-name" text-anchor="middle">y</text>
`;
}

function buildSvg({coordinates = false} = {}) {
  const a = p(left);
  const b = p(right);
  const m = p(midpoint);
  const f = p(flag);
  const s0 = p(starts[0]);
  const s1 = p(starts[1]);

  const ropeDx = b.x - a.x;
  const ropeDy = b.y - a.y;
  const ropePx = Math.hypot(ropeDx, ropeDy);
  const ropeUx = ropeDx / ropePx;
  const ropeUy = ropeDy / ropePx;

  // Horizontal label kept on the lower/right side of the rope's midpoint.
  const ropeLabel = {
    x: m.x + (-ropeUy) * 76,
    y: m.y + ropeUx * 76 + 9
  };

  const gapDx = m.x - f.x;
  const gapDy = m.y - f.y;
  const gapPx = Math.hypot(gapDx, gapDy);
  const gapUx = gapDx / gapPx;
  const gapUy = gapDy / gapPx;
  const gapMid = {x: (f.x + m.x) / 2, y: (f.y + m.y) / 2};

  // Keep the residual-distance label in clear space above/right of the seam.
  const gapLabel = {
    x: gapMid.x + gapUy * 54 + 6,
    y: gapMid.y - gapUx * 54 - 12
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
  <title id="title">Flag, midpoint, and two walkers after six manual ticks</title>
  <desc id="desc">Final positions: left ${fmt(left.x)}, ${fmt(left.y)}; right ${fmt(right.x)}, ${fmt(right.y)}; midpoint ${fmt(midpoint.x)}, ${fmt(midpoint.y)}; rope ${fmt(ropeLength)}; flag gap ${fmt(flagGap)}.</desc>
  <style>
    text { font-family: "DejaVu Sans", Arial, Helvetica, sans-serif; }
    .grid { stroke: #e8ecf2; stroke-width: 1.2; }
    .axis { stroke: #bcc4d0; stroke-width: 1.8; }
    .tick { fill: #687280; font-size: 19px; }
    .axis-name { fill: #4b5563; font-size: 22px; font-style: italic; }
    .start { fill: none; stroke: #7a8496; stroke-width: 2.6; }
    .rope { stroke: #8b5e34; stroke-width: 6; stroke-linecap: round; }
    .person { fill: #111827; stroke: #ffffff; stroke-width: 3; }
    .midpoint { fill: #2563eb; stroke: #ffffff; stroke-width: 3; }
    .flag { stroke: #dc2626; stroke-width: 5.5; stroke-linecap: round; }
    .distance {
      font-size: 27px;
      font-weight: 700;
      paint-order: stroke fill;
      stroke: #ffffff;
      stroke-width: 7px;
      stroke-linejoin: round;
    }
    .rope-label { fill: #6f441d; }
    .gap-label { fill: #b91c1c; }
  </style>

  <rect width="${W}" height="${H}" fill="#ffffff"/>
${coordinates ? coordinateLayer() : ""}
  <!-- Departure positions, retained as thin circles. -->
  <circle cx="${s0.x}" cy="${s0.y}" r="14" class="start"/>
  <circle cx="${s1.x}" cy="${s1.y}" r="14" class="start"/>

  <!-- Rope between the sixth-tick people. -->
  <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="rope"/>
  <text x="${ropeLabel.x.toFixed(2)}" y="${ropeLabel.y.toFixed(2)}" class="distance rope-label" text-anchor="middle">${escapeXml(fmt(ropeLength))}</text>

  <!-- Flag at (8, 30): an open hollow cross. -->
  <g class="flag">
    <line x1="${f.x - 14}" y1="${f.y - 14}" x2="${f.x + 14}" y2="${f.y + 14}"/>
    <line x1="${f.x - 14}" y1="${f.y + 14}" x2="${f.x + 14}" y2="${f.y - 14}"/>
  </g>

  <!-- Sixth-tick people. -->
  <circle cx="${a.x}" cy="${a.y}" r="16" class="person"/>
  <circle cx="${b.x}" cy="${b.y}" r="16" class="person"/>

  <!-- Combined midpoint, exactly on the rope. -->
  <rect x="${(m.x - 11).toFixed(2)}" y="${(m.y - 11).toFixed(2)}" width="22" height="22" rx="2" class="midpoint"/>

  <!-- Residual flag-to-midpoint seam. -->
  <text x="${gapLabel.x.toFixed(2)}" y="${gapLabel.y.toFixed(2)}" class="distance gap-label" text-anchor="middle">${escapeXml(fmt(flagGap))}</text>
</svg>
`;
}

writeFileSync(join(here, "..", "flag-mid.svg"), buildSvg({coordinates: false}), "utf8");
writeFileSync(join(here, "..", "flag-mid-coordinate.svg"), buildSvg({coordinates: true}), "utf8");

console.log("wrote flag-mid.svg and flag-mid-coordinate.svg");
console.log(`left=${fmt(left.x)},${fmt(left.y)} right=${fmt(right.x)},${fmt(right.y)}`);
console.log(`midpoint=${fmt(midpoint.x)},${fmt(midpoint.y)} rope=${fmt(ropeLength)} gap=${fmt(flagGap)}`);
