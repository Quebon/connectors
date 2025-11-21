import { auth } from "@/auth";
import { ConnectorJoinForm } from "@/components/auth/connector-join-form";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

export default async function ConnectorApplyPage() {
  const session = await auth();

  // 1. 비로그인 상태면 로그인 페이지로 안내 (혹은 리다이렉트)
  if (!session?.user?.email) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md text-center space-y-6 bg-white p-8 rounded-xl shadow-sm border">
            <h1 className="text-2xl font-bold text-slate-900">로그인이 필요합니다</h1>
            <p className="text-slate-600">
                커넥터가 되기 위해서는 먼저 깨봉 회원이어야 합니다.<br/>
                로그인 후 다시 시도해주세요.
            </p>
            <div className="flex flex-col gap-3">
                <Button asChild size="lg" className="w-full">
                    <Link href="/login">로그인 하러 가기</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full">
                    <Link href="/join-quebon">아직 회원이 아니신가요?</Link>
                </Button>
            </div>
        </div>
      </div>
    );
  }

  // 2. 이미 신청했거나 승인된 경우 체크
  const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { connectorStatus: true }
  });

  if (user?.connectorStatus === "APPROVED") {
      redirect("/dashboard");
  }

  if (user?.connectorStatus === "PENDING") {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md text-center space-y-6 bg-white p-8 rounded-xl shadow-sm border">
                <div className="text-orange-500 mb-4">
                    <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">심사 진행 중입니다</h1>
                <p className="text-slate-600">
                    현재 커넥터 가입 신청이 접수되어 심사 중입니다.<br/>
                    승인이 완료되면 문자로 알려드리겠습니다.
                </p>
                <Button asChild variant="outline" className="w-full">
                    <Link href="/">메인으로 돌아가기</Link>
                </Button>
            </div>
        </div>
      );
  }

  // 3. 신청 폼 보여주기
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <ConnectorJoinForm />
      </div>
    </div>
  );
}

