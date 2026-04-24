"use client";

import { useState } from "react";
import SubjectSelector, { Subject } from "@/components/SubjectSelector";
import ImageUploader from "@/components/ImageUploader";
import ProblemCountSelector from "@/components/ProblemCountSelector";
import ResultDisplay, { AnalysisResult } from "@/components/ResultDisplay";

export default function Home() {
  const [subject, setSubject] = useState<Subject | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleImageSelect(file: File) {
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  }

  async function handleGenerate() {
    if (!subject) { setError("과목을 선택해주세요."); return; }
    if (!imageFile) { setError("문제 사진을 업로드해주세요."); return; }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("subject", subject);
      formData.append("count", String(count));

      const res = await fetch("/api/analyze", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "알 수 없는 오류");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  const canGenerate = !!subject && !!imageFile && !loading;

  return (
    <main className="min-h-screen bg-black px-4 py-10">
      <div className="max-w-2xl mx-auto">
        {/* 헤더 */}
        <div className="text-center mb-10">
          <h1
            className="text-3xl font-black tracking-tight mb-2"
            style={{ color: "#c0c0c0", textShadow: "0 0 20px rgba(192,192,192,0.6), 0 0 40px rgba(192,192,192,0.3)" }}
          >
            주하의 오답노트
          </h1>
          <p className="text-gray-600 text-sm">문제 사진을 업로드하면 AI가 유사 문제를 만들어드립니다</p>
        </div>

        {/* 과목 선택 */}
        <section className="neon-border rounded-xl p-6 mb-5">
          <h2 className="text-xs text-gray-500 uppercase tracking-widest mb-4">과목 선택</h2>
          <SubjectSelector selected={subject} onChange={setSubject} />
        </section>

        {/* 이미지 업로드 */}
        <section className="neon-border rounded-xl p-6 mb-5">
          <h2 className="text-xs text-gray-500 uppercase tracking-widest mb-4">문제 사진 업로드</h2>
          <ImageUploader onImageSelect={handleImageSelect} previewUrl={previewUrl} />
        </section>

        {/* 문제 개수 + 생성 버튼 */}
        <section className="neon-border rounded-xl p-6 mb-5">
          <h2 className="text-xs text-gray-500 uppercase tracking-widest mb-4">생성 개수 설정</h2>
          <ProblemCountSelector count={count} onChange={setCount} />
        </section>

        {/* 오류 메시지 */}
        {error && (
          <div className="mb-4 p-3 rounded-lg text-sm text-red-400 border border-red-900 bg-red-950/30">
            {error}
          </div>
        )}

        {/* 문제 생성하기 버튼 */}
        <button
          onClick={handleGenerate}
          disabled={!canGenerate}
          className={`neon-btn w-full py-4 rounded-xl text-base tracking-widest ${loading ? "loading-pulse" : ""}`}
        >
          {loading ? "AI가 문제를 분석 중입니다..." : "문제 생성하기"}
        </button>

        {/* 결과 */}
        {result && <ResultDisplay result={result} />}
      </div>
    </main>
  );
}
