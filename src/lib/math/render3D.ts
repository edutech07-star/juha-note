import { Solid3DFigureSpec } from "./types";

const W = 360;
const H = 300;
const PAD = 50;
const ISO = Math.PI / 6; // 30°

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** SVG 텍스트 라벨 이스케이프 (스펙/GPT 출처 → XSS 방지). */
const esc = (s: string): string =>
  s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!));

/** 3D 좌표 → 등각투영 2D 좌표 (y는 위쪽이 양수). */
function projectIso(x: number, y: number, z: number): [number, number] {
  const sx = (x - z) * Math.cos(ISO);
  const sy = y + (x + z) * Math.sin(ISO);
  return [sx, sy];
}

function makeFit(coords: [number, number][]) {
  const xs = coords.map((c) => c[0]);
  const ys = coords.map((c) => c[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min((W - 2 * PAD) / spanX, (H - 2 * PAD) / spanY);
  return (x: number, y: number): [number, number] => [
    PAD + (x - minX) * scale,
    H - (PAD + (y - minY) * scale), // SVG y 반전
  ];
}

function line(
  a: [number, number],
  b: [number, number],
  dashed: boolean,
): string {
  const dash = dashed ? ` stroke-dasharray="5 4"` : "";
  return `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(
    1,
  )}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(
    1,
  )}" stroke="#e0e0e0" stroke-width="2"${dash} />`;
}

function wrap(parts: string[]): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<rect width="${W}" height="${H}" fill="#0a0a0a" />`,
    ...parts,
    `</svg>`,
  ].join("");
}

export function render3D(spec: Solid3DFigureSpec): string {
  const round =
    spec.solidType === "cylinder" ||
    spec.solidType === "cone" ||
    spec.solidType === "sphere";

  // 원기둥/원뿔/구는 정점 모델이 없으므로 매개변수 형태로 그린다.
  if (round || !spec.vertices) {
    return renderRound(spec);
  }

  const names = Object.keys(spec.vertices);
  const projected: Record<string, [number, number]> = {};
  for (const n of names) {
    const v = spec.vertices[n];
    if (finite(v?.[0]) && finite(v?.[1]) && finite(v?.[2])) {
      projected[n] = projectIso(v[0], v[1], v[2]);
    }
  }
  const coords = Object.values(projected);
  if (coords.length === 0) return renderRound(spec);

  const fit = makeFit(coords);
  const screen: Record<string, [number, number]> = {};
  for (const n of Object.keys(projected)) {
    screen[n] = fit(projected[n][0], projected[n][1]);
  }

  const parts: string[] = [];
  // 점선(가려진 모서리)을 먼저 그려 실선이 위로 오게 한다.
  const edges = (spec.edges ?? []).slice().sort((a, b) => {
    return (a.dashed ? 0 : 1) - (b.dashed ? 0 : 1);
  });
  for (const e of edges) {
    const a = screen[e.from];
    const b = screen[e.to];
    if (!a || !b) continue;
    parts.push(line(a, b, !!e.dashed));
  }

  // 정점 라벨
  for (const n of Object.keys(screen)) {
    const [x, y] = screen[n];
    parts.push(
      `<text x="${(x + 6).toFixed(1)}" y="${(y - 6).toFixed(
        1,
      )}" fill="#c0c0c0" font-size="13" font-family="sans-serif">${esc(n)}</text>`,
    );
  }

  return wrap(parts);
}

/** 원기둥/원뿔/구 간이 렌더 (실루엣). */
function renderRound(spec: Solid3DFigureSpec): string {
  const cx = W / 2;
  const parts: string[] = [];
  const stroke = `stroke="#e0e0e0" stroke-width="2" fill="none"`;

  if (spec.solidType === "sphere") {
    parts.push(`<circle cx="${cx}" cy="${H / 2}" r="100" ${stroke} />`);
    parts.push(
      `<ellipse cx="${cx}" cy="${H / 2}" rx="100" ry="30" ${stroke} stroke-dasharray="5 4" />`,
    );
  } else if (spec.solidType === "cylinder") {
    const top = 70;
    const bot = 230;
    parts.push(`<ellipse cx="${cx}" cy="${top}" rx="80" ry="22" ${stroke} />`);
    parts.push(
      `<path d="M ${cx - 80} ${top} A 80 22 0 0 0 ${cx + 80} ${top}" ${stroke} stroke-dasharray="5 4" />`,
    );
    parts.push(
      `<path d="M ${cx - 80} ${bot} A 80 22 0 0 0 ${cx + 80} ${bot}" ${stroke} />`,
    );
    parts.push(
      `<path d="M ${cx - 80} ${bot} A 80 22 0 0 1 ${cx + 80} ${bot}" ${stroke} stroke-dasharray="5 4" />`,
    );
    parts.push(line([cx - 80, top], [cx - 80, bot], false));
    parts.push(line([cx + 80, top], [cx + 80, bot], false));
  } else {
    // cone
    const apex: [number, number] = [cx, 60];
    const bot = 230;
    parts.push(`<ellipse cx="${cx}" cy="${bot}" rx="80" ry="22" ${stroke} />`);
    parts.push(line(apex, [cx - 80, bot], false));
    parts.push(line(apex, [cx + 80, bot], false));
  }

  return wrap(parts);
}
