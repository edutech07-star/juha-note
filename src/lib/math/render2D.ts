import { Geometry2DFigureSpec } from "./types";

const W = 360;
const H = 300;
const PAD = 40;

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** SVG 텍스트로 들어가는 라벨 이스케이프 (스펙/ GPT 출처 → XSS 방지). */
const esc = (s: string): string =>
  s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!));

/** 좌표들을 viewBox에 맞게 평행이동·스케일하는 변환 함수 생성. */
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

  return (x: number, y: number): [number, number] => {
    const sx = PAD + (x - minX) * scale;
    // SVG는 y가 아래로 증가 → 수학 좌표계 기준 위아래 반전
    const sy = H - (PAD + (y - minY) * scale);
    return [sx, sy];
  };
}

export function render2D(spec: Geometry2DFigureSpec): string {
  const names = Object.keys(spec.points);
  const coords = names
    .map((n) => spec.points[n])
    .filter((p): p is [number, number] => finite(p?.[0]) && finite(p?.[1]));

  if (coords.length === 0) {
    throw new Error("render2D: 유효한 좌표가 없습니다.");
  }

  const fit = makeFit(coords);
  const screen: Record<string, [number, number]> = {};
  for (const n of names) {
    const p = spec.points[n];
    if (finite(p?.[0]) && finite(p?.[1])) screen[n] = fit(p[0], p[1]);
  }

  const parts: string[] = [];

  // 변
  for (const [a, b] of spec.segments) {
    const pa = screen[a];
    const pb = screen[b];
    if (!pa || !pb) continue;
    parts.push(
      `<line x1="${pa[0].toFixed(1)}" y1="${pa[1].toFixed(1)}" x2="${pb[0].toFixed(
        1,
      )}" y2="${pb[1].toFixed(1)}" stroke="#e0e0e0" stroke-width="2" />`,
    );
  }

  // 원
  for (const c of spec.circles ?? []) {
    const center = spec.points[c.center];
    if (!center) continue;
    const cs = fit(center[0], center[1]);
    // 반지름도 같은 스케일로: x축 기준 두 점 거리로 환산
    const edge = fit(center[0] + c.radius, center[1]);
    const r = Math.abs(edge[0] - cs[0]);
    parts.push(
      `<circle cx="${cs[0].toFixed(1)}" cy="${cs[1].toFixed(1)}" r="${r.toFixed(
        1,
      )}" fill="none" stroke="#e0e0e0" stroke-width="2" />`,
    );
  }

  // 정점 + 이름
  for (const n of Object.keys(screen)) {
    const [x, y] = screen[n];
    parts.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#c0c0c0" />`,
    );
    parts.push(
      `<text x="${(x + 6).toFixed(1)}" y="${(y - 6).toFixed(
        1,
      )}" fill="#c0c0c0" font-size="14" font-family="sans-serif">${esc(n)}</text>`,
    );
  }

  // 측정값 라벨
  for (const m of spec.measurements ?? []) {
    if (m.type === "length") {
      const [a, b] = m.target.split("-");
      const pa = screen[a];
      const pb = screen[b];
      if (!pa || !pb) continue;
      const mx = (pa[0] + pb[0]) / 2;
      const my = (pa[1] + pb[1]) / 2;
      const text = m.label ?? (finite(m.value) ? String(m.value) : "");
      if (text)
        parts.push(
          `<text x="${mx.toFixed(1)}" y="${(my - 4).toFixed(
            1,
          )}" fill="#9aa0ff" font-size="13" font-family="sans-serif" text-anchor="middle">${esc(text)}</text>`,
        );
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<rect width="${W}" height="${H}" fill="#0a0a0a" />`,
    ...parts,
    `</svg>`,
  ].join("");
}
