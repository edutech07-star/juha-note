import {
  MathFigureSpec,
  NormalizedFigureResult,
  Solid3DFigureSpec,
  SolidEdge,
} from "./types";
import { buildFallbackFigureFromText } from "./fallbackFigure";

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

function inferFirstNumber(text: string): number | null {
  const m = text.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

type V3 = [number, number, number];

/** solidType + base + height로 정점/모서리를 생성. 가려진 모서리는 dashed=true. */
function buildSolidGeometry(
  spec: Solid3DFigureSpec,
): { vertices: Record<string, V3>; edges: SolidEdge[] } | null {
  const h = finite(spec.height) ? spec.height : 4;
  const base = spec.base;

  let vertices: Record<string, V3>;
  let edges: { from: string; to: string }[];

  if (spec.solidType === "cube" || spec.solidType === "cuboid") {
    const w = spec.solidType === "cube" ? h : base?.w ?? 5;
    const d = spec.solidType === "cube" ? h : base?.d ?? 3;
    const hh = spec.solidType === "cube" ? h : h;
    vertices = {
      A: [0, 0, 0], B: [w, 0, 0], C: [w, 0, d], D: [0, 0, d],
      E: [0, hh, 0], F: [w, hh, 0], G: [w, hh, d], H: [0, hh, d],
    };
    edges = [
      { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "D" }, { from: "D", to: "A" },
      { from: "E", to: "F" }, { from: "F", to: "G" }, { from: "G", to: "H" }, { from: "H", to: "E" },
      { from: "A", to: "E" }, { from: "B", to: "F" }, { from: "C", to: "G" }, { from: "D", to: "H" },
    ];
  } else if (spec.solidType === "prism") {
    const e = base?.edge ?? 4;
    const back = e * Math.sin(Math.PI / 3);
    vertices = {
      A: [0, 0, 0], B: [e, 0, 0], C: [e / 2, 0, back],
      D: [0, h, 0], E: [e, h, 0], F: [e / 2, h, back],
    };
    edges = [
      { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "A" },
      { from: "D", to: "E" }, { from: "E", to: "F" }, { from: "F", to: "D" },
      { from: "A", to: "D" }, { from: "B", to: "E" }, { from: "C", to: "F" },
    ];
  } else if (spec.solidType === "pyramid") {
    const w = base?.w ?? 4;
    const d = base?.d ?? 4;
    vertices = {
      A: [0, 0, 0], B: [w, 0, 0], C: [w, 0, d], D: [0, 0, d],
      P: [w / 2, h, d / 2],
    };
    edges = [
      { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "D" }, { from: "D", to: "A" },
      { from: "A", to: "P" }, { from: "B", to: "P" }, { from: "C", to: "P" }, { from: "D", to: "P" },
    ];
  } else {
    return null; // 원기둥/원뿔/구는 정점 모델 없음 → 렌더러가 직접 처리
  }

  // 가려진 정점 = 가장 뒤(최대 x+z) 바닥(최소 y) 정점 → 그 정점에 닿는 모서리는 점선
  const ys = Object.values(vertices).map((v) => v[1]);
  const minY = Math.min(...ys);
  let hidden = "";
  let maxDepth = -Infinity;
  for (const [name, v] of Object.entries(vertices)) {
    if (Math.abs(v[1] - minY) < 1e-6 && v[0] + v[2] > maxDepth) {
      maxDepth = v[0] + v[2];
      hidden = name;
    }
  }

  const withDash: SolidEdge[] = edges.map((e) => ({
    ...e,
    dashed: e.from === hidden || e.to === hidden,
  }));

  return { vertices, edges: withDash };
}

export function normalizeFigureSpec(
  raw: unknown,
  problemText: string,
): NormalizedFigureResult {
  const warnings: string[] = [];
  let figure = raw as MathFigureSpec | null | undefined;

  // 1. GPT가 스펙 자체를 안 냄 → 텍스트 기반 fallback
  if (!figure || typeof figure !== "object" || !("kind" in figure)) {
    warnings.push("GPT가 figureSpec을 내지 않음 → fallback 시도");
    figure = buildFallbackFigureFromText(problemText) ?? undefined;
    if (!figure) return { figure: null, warnings };
  }

  if (figure.kind === "solid3d") {
    // 2. 누락 필드 기본값 보정
    if (!finite(figure.height)) {
      figure.height = inferFirstNumber(problemText) ?? 5;
      warnings.push("height 누락 → 기본값 보정");
    }
    figure.view ??= { projection: "isometric", hiddenLineStyle: "dashed" };

    // 3. 정점/모서리 누락 → solidType 기반 생성
    const needsGeom =
      !figure.vertices ||
      Object.keys(figure.vertices).length === 0 ||
      !figure.edges ||
      figure.edges.length === 0;
    if (needsGeom) {
      const geom = buildSolidGeometry(figure);
      if (geom) {
        figure.vertices = geom.vertices;
        figure.edges = geom.edges;
        warnings.push("정점/모서리 누락 → solidType 기반 생성");
      }
    }
  } else if (figure.kind === "geometry2d") {
    figure.segments ??= [];
    figure.points ??= {};
    // 4. NaN/비유한 좌표 방어
    for (const [k, p] of Object.entries(figure.points)) {
      if (!finite(p?.[0]) || !finite(p?.[1])) {
        warnings.push(`좌표 ${k} 비정상 → 제거`);
        delete figure.points[k];
      }
    }
  }

  return { figure, warnings };
}
