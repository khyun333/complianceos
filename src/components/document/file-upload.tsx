"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn, fileSizeToString } from "@/lib/utils";

interface FileUploadProps {
  productId: string;
  workspaceId: string;
  onUploadComplete?: () => void;
}

const DOC_TYPES = [
  { value: "label", label: "라벨/패키지" },
  { value: "ingredient_list", label: "성분표" },
  { value: "marketing_copy", label: "마케팅 카피" },
  { value: "other", label: "기타" },
];

const ACCEPTED = ".pdf,.png,.jpg,.jpeg,.webp,.txt";

export function FileUpload({ productId, workspaceId, onUploadComplete }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState("marketing_copy");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback((f: File) => {
    if (f.size > 10 * 1024 * 1024) {
      setError("파일 크기는 10MB 이하여야 합니다");
      return;
    }
    setFile(f);
    setError("");
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError("");

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError("로그인이 필요합니다"); setUploading(false); return; }

    // Upload to storage
    const ext = file.name.split(".").pop();
    const path = `${workspaceId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: storageError } = await supabase.storage
      .from("documents")
      .upload(path, file, { contentType: file.type });

    if (storageError) {
      setError(storageError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("documents").getPublicUrl(path);

    // Extract text if text file
    let extractedText: string | null = null;
    if (file.type === "text/plain") {
      extractedText = await file.text();
    }

    // Save metadata
    const { error: dbError } = await supabase.from("documents").insert({
      product_id: productId,
      doc_type: docType as any,
      file_name: file.name,
      file_url: urlData.publicUrl,
      file_size_bytes: file.size,
      mime_type: file.type,
      extracted_text: extractedText,
      uploaded_by: user.id,
      version: 1,
    });

    if (dbError) {
      setError(dbError.message);
      setUploading(false);
      return;
    }

    setFile(null);
    setUploading(false);
    onUploadComplete?.();
  }

  return (
    <div className="space-y-4">
      {/* Doc type selector */}
      <div className="flex gap-2">
        {DOC_TYPES.map((dt) => (
          <button
            key={dt.value}
            type="button"
            onClick={() => setDocType(dt.value)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
              docType === dt.value
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-slate-200 text-slate-500 hover:bg-slate-50",
            )}
          >
            {dt.label}
          </button>
        ))}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition",
          dragOver ? "border-brand-400 bg-brand-50" : "border-slate-200 bg-slate-50",
          file && "border-green-300 bg-green-50",
        )}
      >
        {file ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-900">{file.name}</p>
            <p className="text-xs text-slate-500">{fileSizeToString(file.size)}</p>
            <button
              onClick={() => setFile(null)}
              className="text-xs text-red-600 hover:text-red-800"
            >
              제거
            </button>
          </div>
        ) : (
          <>
            <svg className="mb-3 h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm text-slate-600">
              파일을 드래그하거나{" "}
              <label className="cursor-pointer font-medium text-brand-600 hover:text-brand-700">
                클릭하여 업로드
                <input type="file" className="hidden" accept={ACCEPTED} onChange={handleInputChange} />
              </label>
            </p>
            <p className="mt-1 text-xs text-slate-400">PDF, 이미지, 텍스트 · 최대 10MB</p>
          </>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {file && (
        <Button onClick={handleUpload} loading={uploading} className="w-full">
          업로드
        </Button>
      )}
    </div>
  );
}
