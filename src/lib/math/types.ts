// 수학 문제 도형 스키마.
// 단일 진입점: MathFigureSpec → normalize → validate → render.

export type MathFigureSpec = Geometry2DFigureSpec | Solid3DFigureSpec;

export type Geometry2DFigureSpec = {
  kind: "geometry2d";
  figureType: "triangle" | "circle" | "quadrilateral" | "polygon";
  /** 정점 이름 → 좌표. solver가 없으므로 GPT/fallback가 채우거나 normalize가 보정. */
  points: Record<string, [number, number]>;
  /** 변: [정점A, 정점B] */
  segments: [string, string][];
  circles?: { center: string; radius: number }[];
  labels?: string[];
  measurements?: Measurement2D[];
};

export type Measurement2D = {
  type: "length" | "angle";
  /** length면 "A-B", angle이면 꼭짓점 "B" */
  target: string;
  label?: string;
  value?: number;
};

export type Solid3DFigureSpec = {
  kind: "solid3d";
  solidType:
    | "cube"
    | "cuboid"
    | "prism"
    | "pyramid"
    | "cylinder"
    | "cone"
    | "sphere";
  /** 밑면 정보. vertices가 없을 때 normalize가 이걸로 정점을 생성. */
  base?: {
    type: "regular" | "rectangle";
    sides?: number;
    edge?: number;
    w?: number;
    d?: number;
  };
  height?: number;
  vertices?: Record<string, [number, number, number]>;
  edges?: SolidEdge[];
  labels?: string[];
  measurements?: Measurement3D[];
  view?: {
    projection: "isometric" | "cabinet";
    hiddenLineStyle: "dashed" | "hidden";
  };
};

export type SolidEdge = {
  from: string;
  to: string;
  /** 투영상 가려지는 모서리 → 점선 */
  dashed?: boolean;
};

export type Measurement3D = {
  type: "length" | "angle" | "volume" | "area";
  target?: string;
  label?: string;
  value?: number;
};

// ── 파이프라인 결과 타입 ─────────────────────────────

export type NormalizedFigureResult = {
  figure: MathFigureSpec | null;
  warnings: string[];
};

export type FigureValidationIssue = {
  rule: string;
  ok: boolean;
  level: "error" | "warn";
  detail?: string;
};

export type FigureValidationResult = {
  ok: boolean;
  issues: FigureValidationIssue[];
};

export type RenderResult = {
  svg: string | null;
  warnings: string[];
  figureErrors: FigureValidationIssue[];
};
