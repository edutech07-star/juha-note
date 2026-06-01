import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { renderMathFigure } from "@/lib/math/renderMathFigure";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const FIGURE_SYSTEM_PROMPT = `당신은 중학교 수학 문제의 도형을 JSON 스펙으로 만드는 도구입니다.
아래 두 형식 중 하나만, 마크다운 코드블록 없이 순수 JSON으로 반환하세요. 도형이 필요 없으면 null을 반환하세요.

평면도형:
{ "kind": "geometry2d", "figureType": "triangle"|"circle"|"quadrilateral"|"polygon",
  "points": { "A": [x, y], ... }, "segments": [["A","B"], ...],
  "measurements": [{ "type": "length"|"angle", "target": "A-B", "label": "5cm" }] }

입체도형:
{ "kind": "solid3d", "solidType": "cube"|"cuboid"|"prism"|"pyramid"|"cylinder"|"cone"|"sphere",
  "base": { "type": "rectangle"|"regular", "w": 5, "d": 3, "edge": 4, "sides": 3 },
  "height": 4 }
정점/모서리는 생략해도 됩니다(서버가 생성). 좌표는 단순한 정수를 쓰세요.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const problemText: string = body?.problemText ?? "";

    // 테스트/직접 입력 경로: raw 스펙이 오면 GPT 건너뜀
    if (body?.raw !== undefined) {
      const result = renderMathFigure(body.raw, problemText);
      return NextResponse.json(result);
    }

    if (!problemText) {
      return NextResponse.json({ error: "problemText가 필요합니다." }, { status: 400 });
    }

    // GPT-4o로 figureSpec 생성 — 실패해도 normalize/fallback이 받아낸다.
    let raw: unknown = null;
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: FIGURE_SYSTEM_PROMPT },
          { role: "user", content: `다음 문제의 도형을 만드세요:\n${problemText}` },
        ],
        max_tokens: 1000,
        temperature: 0.2,
      });
      const content = response.choices[0]?.message?.content ?? "";
      const cleaned = content.replace(/```json\n?|\n?```/g, "").trim();
      if (cleaned && cleaned !== "null") raw = JSON.parse(cleaned);
    } catch {
      raw = null; // GPT/파싱 실패 → fallback 경로로
    }

    const result = renderMathFigure(raw, problemText);
    return NextResponse.json(result);
  } catch (e) {
    // 어떤 경우에도 앱을 죽이지 않는다.
    return NextResponse.json(
      { svg: null, warnings: [`서버 오류: ${String(e)}`], figureErrors: [] },
      { status: 200 },
    );
  }
}
