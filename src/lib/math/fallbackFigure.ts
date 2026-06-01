import { MathFigureSpec } from "./types";

/** GPT가 figureSpec을 못 냈을 때 문제 텍스트에서 도형 유형을 추론. */
export function buildFallbackFigureFromText(text: string): MathFigureSpec | null {
  // ── 3D 입체 ──
  if (/삼각기둥|triangular\s*prism/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "prism",
      base: { type: "regular", sides: 3, edge: 4 },
      height: 6,
      labels: ["A", "B", "C", "D", "E", "F"],
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/정육면체|cube/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "cube",
      base: { type: "rectangle", w: 4, d: 4 },
      height: 4,
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/직육면체|cuboid|rectangular\s*prism/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "cuboid",
      base: { type: "rectangle", w: 5, d: 3 },
      height: 4,
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/사각뿔|각뿔|pyramid/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "pyramid",
      base: { type: "rectangle", w: 4, d: 4 },
      height: 5,
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/원기둥|cylinder/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "cylinder",
      base: { type: "regular", edge: 3 },
      height: 6,
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/원뿔|cone/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "cone",
      base: { type: "regular", edge: 3 },
      height: 6,
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }
  if (/구\b|공\b|sphere/i.test(text)) {
    return {
      kind: "solid3d",
      solidType: "sphere",
      base: { type: "regular", edge: 3 },
      view: { projection: "isometric", hiddenLineStyle: "dashed" },
    };
  }

  // ── 2D 평면도형 ──
  if (/삼각형|triangle/i.test(text)) {
    return {
      kind: "geometry2d",
      figureType: "triangle",
      points: { A: [0, 0], B: [4, 0], C: [1.5, 3] },
      segments: [
        ["A", "B"],
        ["B", "C"],
        ["C", "A"],
      ],
    };
  }
  if (/원\b|circle/i.test(text)) {
    return {
      kind: "geometry2d",
      figureType: "circle",
      points: { O: [0, 0] },
      segments: [],
      circles: [{ center: "O", radius: 3 }],
    };
  }
  if (/사각형|정사각형|직사각형|quadrilateral|rectangle|square/i.test(text)) {
    return {
      kind: "geometry2d",
      figureType: "quadrilateral",
      points: { A: [0, 0], B: [4, 0], C: [4, 3], D: [0, 3] },
      segments: [
        ["A", "B"],
        ["B", "C"],
        ["C", "D"],
        ["D", "A"],
      ],
    };
  }

  return null; // 도형 추론 실패 → 호출부에서 도형 null 처리
}
