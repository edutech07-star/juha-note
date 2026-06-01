import {
  FigureValidationIssue,
  FigureValidationResult,
  MathFigureSpec,
  Solid3DFigureSpec,
} from "./types";

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

function ok(rule: string): FigureValidationIssue {
  return { rule, ok: true, level: "warn" };
}
function err(rule: string, detail: string): FigureValidationIssue {
  return { rule, ok: false, level: "error", detail };
}
function warn(rule: string, detail: string): FigureValidationIssue {
  return { rule, ok: false, level: "warn", detail };
}

/** 절대 throw 하지 않는다. 문제는 issues로만 보고. */
export function validateFigure(figure: MathFigureSpec): FigureValidationResult {
  const issues: FigureValidationIssue[] = [];
  try {
    if (figure.kind === "solid3d") validateSolid(figure, issues);
    else validate2D(figure, issues);
  } catch (e) {
    issues.push(err("VALIDATOR_CRASH", String(e)));
  }
  const hasError = issues.some((i) => !i.ok && i.level === "error");
  return { ok: !hasError, issues };
}

function validate2D(
  figure: Extract<MathFigureSpec, { kind: "geometry2d" }>,
  issues: FigureValidationIssue[],
): void {
  const names = Object.keys(figure.points);
  if (names.length === 0) {
    issues.push(err("VERTICES_EXIST", "정점이 하나도 없습니다."));
    return;
  }
  for (const n of names) {
    const p = figure.points[n];
    if (!finite(p?.[0]) || !finite(p?.[1])) {
      issues.push(err("VERTICES_EXIST", `정점 ${n} 좌표 비정상.`));
    }
  }
  for (const [a, b] of figure.segments) {
    if (!(a in figure.points) || !(b in figure.points)) {
      issues.push(err("EDGES_CONNECT_VALID_VERTICES", `변 ${a}-${b} 끝점 누락.`));
    }
  }
}

const VOLUME: Record<string, (s: Solid3DFigureSpec) => number | null> = {
  cube: (s) => (finite(s.height) ? s.height ** 3 : null),
  cuboid: (s) =>
    finite(s.base?.w) && finite(s.base?.d) && finite(s.height)
      ? s.base!.w! * s.base!.d! * s.height!
      : null,
};

function validateSolid(
  s: Solid3DFigureSpec,
  issues: FigureValidationIssue[],
): void {
  const round =
    s.solidType === "cylinder" ||
    s.solidType === "cone" ||
    s.solidType === "sphere";

  // VERTICES_EXIST + EDGES_CONNECT_VALID_VERTICES (정점 모델이 있는 경우만)
  if (!round) {
    const verts = s.vertices ?? {};
    if (Object.keys(verts).length === 0) {
      issues.push(err("VERTICES_EXIST", "정점이 생성되지 않았습니다."));
    } else {
      issues.push(ok("VERTICES_EXIST"));
    }
    let edgesOk = true;
    for (const e of s.edges ?? []) {
      if (!(e.from in verts) || !(e.to in verts)) {
        edgesOk = false;
        issues.push(
          err("EDGES_CONNECT_VALID_VERTICES", `모서리 ${e.from}-${e.to} 끝점 없음.`),
        );
      }
    }
    if (edgesOk) issues.push(ok("EDGES_CONNECT_VALID_VERTICES"));

    // HIDDEN_EDGES_DASHED: 점선 모서리가 하나라도 있어야 입체감이 산다
    const hasDashed = (s.edges ?? []).some((e) => e.dashed);
    if (!hasDashed) {
      issues.push(warn("HIDDEN_EDGES_DASHED", "가려진 모서리(점선)가 없습니다."));
    }
  }

  // VOLUME_FORMULA_CONSISTENT: 명시된 부피가 공식 계산값과 맞는지
  const volMeas = (s.measurements ?? []).find((m) => m.type === "volume");
  if (volMeas && finite(volMeas.value) && VOLUME[s.solidType]) {
    const expected = VOLUME[s.solidType](s);
    if (expected !== null && Math.abs(expected - volMeas.value) > 1e-3) {
      issues.push(
        err(
          "VOLUME_FORMULA_CONSISTENT",
          `부피 ${volMeas.value} ≠ 공식값 ${expected}.`,
        ),
      );
    }
  }
}
