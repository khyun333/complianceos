import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report/report-view";
import Link from "next/link";

interface Props {
  params: { token: string };
}

export default async function SharePage({ params }: Props) {
  const supabase = createServerSupabaseClient();

  const { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("share_token", params.token)
    .eq("is_public", true)
    .single();

  if (!report) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-xl font-bold text-slate-900">리포트를 찾을 수 없습니다</h1>
        <p className="mt-2 text-sm text-slate-500">
          이 링크가 만료되었거나, 리포트가 비공개로 전환되었을 수 있습니다.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          ComplianceOS 홈으로
        </Link>
      </div>
    );
  }

  // Check expiry
  if (report.expires_at && new Date(report.expires_at) < new Date()) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="text-5xl mb-4">⏰</div>
        <h1 className="text-xl font-bold text-slate-900">리포트가 만료되었습니다</h1>
        <p className="mt-2 text-sm text-slate-500">
          공유 링크의 유효 기간이 지났습니다. 리포트 소유자에게 새 링크를 요청하세요.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Shared report banner */}
      <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-3 text-center">
        <p className="text-sm text-blue-700">
          이 리포트는 <strong>읽기 전용</strong>으로 공유되었습니다.
          <span className="ml-1">
            <Link href="/" className="font-medium underline hover:text-blue-900">
              ComplianceOS 자세히 보기
            </Link>
          </span>
        </p>
      </div>

      <ReportView
        reportData={report.report_data}
        title={report.title}
        generatedAt={report.created_at}
        shareToken={report.share_token}
        isPublic={true}
      />
    </div>
  );
}
