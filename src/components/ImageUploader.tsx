"use client";

import { useRef, useState, DragEvent, ChangeEvent } from "react";
import Image from "next/image";

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  previewUrl: string | null;
}

export default function ImageUploader({ onImageSelect, previewUrl }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      onImageSelect(file);
    }
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onImageSelect(file);
  }

  return (
    <div
      className={`upload-zone rounded-xl p-8 text-center cursor-pointer ${isDragging ? "drag-over" : ""}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />
      {previewUrl ? (
        <div className="relative">
          <Image
            src={previewUrl}
            alt="업로드된 문제"
            width={600}
            height={400}
            className="max-h-64 mx-auto object-contain rounded-lg"
            style={{ width: "auto", height: "auto", maxHeight: "16rem" }}
          />
          <p className="mt-3 text-xs text-gray-500">클릭하여 다른 이미지 선택</p>
        </div>
      ) : (
        <div className="py-6">
          <div className="text-5xl mb-4" style={{ filter: "drop-shadow(0 0 8px rgba(192,192,192,0.6))" }}>
            📷
          </div>
          <p className="text-gray-300 text-sm">
            문제 사진을 드래그하거나 <span className="text-gray-100 underline">클릭하여 업로드</span>
          </p>
          <p className="text-gray-600 text-xs mt-2">JPG, PNG, WEBP 지원</p>
        </div>
      )}
    </div>
  );
}
