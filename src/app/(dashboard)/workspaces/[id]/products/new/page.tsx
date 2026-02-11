"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/index";

const CATEGORIES = [
  { value: "", label: "카테고리 선택" },
  { value: "moisturizer", label: "모이스처라이저" },
  { value: "serum", label: "세럼/에센스" },
  { value: "cleanser", label: "클렌저" },
  { value: "sunscreen", label: "선스크린/자외선차단" },
  { value: "mask", label: "마스크/팩" },
  { value: "toner", label: "토너/스킨" },
  { value: "lip", label: "립 제품" },
  { value: "hair", label: "헤어케어" },
  { value: "body", label: "바디케어" },
  { value: "other", label: "기타" },
];

const CHANNELS = [
  { id: "amazon", label: "Amazon US" },
  { id: "tiktok_shop", label: "TikTok Shop" },
  { id: "dtc", label: "DTC (자사몰)" },
  { id: "walmart", label: "Walmart" },
  { id: "wholesale", label: "도매/오프라인" },
];

export default function NewProductPage() {
  const params = useParams();
  const workspaceId = params.id as string;
  const router = useRouter();

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleChannel(channelId: string) {
    setSelectedChannels((prev) =>
      prev.includes(channelId)
        ? prev.filter((c) => c !== channelId)
        : [...prev, channelId],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    // Create product
    const { data: product, error: createError } = await supabase
      .from("products")
      .insert({
        workspace_id: workspaceId,
        name,
        sku: sku || null,
        category: category || null,
        target_channels: selectedChannels,
        status: "draft",
        created_by: user.id,
      })
      .select()
      .single();

    if (createError) {
      setError(createError.message);
      setLoading(false);
      return;
    }

    // Auto-create checklist instances
    const { data: templates } = await supabase
      .from("checklist_templates")
      .select("id, items")
      .eq("is_default", true);

    if (templates && templates.length > 0) {
      const instances = templates.map((t: any) => ({
        product_id: product.id,
        template_id: t.id,
        results: (t.items as any[]).map((item: any) => ({
          item_id: item.id,
          status: "pending",
          note: "",
        })),
        risk_score: null,
        high_risk_count: 0,
        medium_risk_count: 0,
        low_risk_count: 0,
      }));

      await supabase.from("checklist_results").insert(instances);
    }

    router.push(`/workspaces/${workspaceId}/products/${product.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">새 제품 등록</h1>
        <p className="mt-1 text-sm text-slate-500">
          SKU 정보를 입력하면 체크리스트가 자동 생성됩니다
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="제품명 *"
            placeholder="예: COSRX Advanced Snail 96 Mucin Power Essence"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="SKU (선택)"
            placeholder="예: CRX-SNL-96-100"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />

          <Select
            label="카테고리"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={CATEGORIES}
          />

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              판매 채널
            </label>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => toggleChannel(ch.id)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    selectedChannels.includes(ch.id)
                      ? "border-brand-300 bg-brand-50 text-brand-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={loading}>
              제품 등록
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.back()}
            >
              취소
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
