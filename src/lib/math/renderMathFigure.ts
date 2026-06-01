import { MathFigureSpec, RenderResult } from "./types";
import { normalizeFigureSpec } from "./normalizeFigureSpec";
import { validateFigure } from "./validateFigure";
import { render2D } from "./render2D";
import { render3D } from "./render3D";

/**
 * 전체 파이프라인. GPT를 믿지 않고 normalize → validate → render 순서를 강제한다.
 * 어떤 단계도 throw로 앱을 죽이지 않는다. 도형 실패 시 svg=null만 반환.
 */
export function renderMathFigure(raw: unknown, problemText: string): RenderResult {
  const { figure, warnings } = normalizeFigureSpec(raw, problemText);

  if (!figure) {
    return { svg: null, warnings, figureErrors: [] };
  }

  const validation = validateFigure(figure);
  if (!validation.ok) {
    return {
      svg: null,
      warnings,
      figureErrors: validation.issues.filter((i) => !i.ok && i.level === "error"),
    };
  }

  try {
    const svg = renderByKind(figure);
    const figureErrors = validation.issues.filter((i) => !i.ok && i.level === "error");
    return { svg, warnings, figureErrors };
  } catch (e) {
    return {
      svg: null,
      warnings: [...warnings, `렌더 실패: ${String(e)}`],
      figureErrors: [],
    };
  }
}

function renderByKind(figure: MathFigureSpec): string {
  switch (figure.kind) {
    case "geometry2d":
      return render2D(figure);
    case "solid3d":
      return render3D(figure);
  }
}
