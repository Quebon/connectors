import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function LandingPage() {
  const session = await auth();
  let connectorStatus = "NONE";
  let userRole = "USER";

  // 1. 세션 및 상태 확인
  if (session?.user?.email) {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { connectorStatus: true, role: true }
    });
    
    if (user) {
      connectorStatus = user.connectorStatus;
      userRole = user.role;
    }
  }

  // 2. 관리자라면 관리자 페이지로, 승인된 커넥터라면 대시보드로 이동
  if (userRole === "ADMIN") {
    redirect("/admin");
  } else if (connectorStatus === "APPROVED") {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* ==================== Header ==================== */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          
          {/* Logo */}
          <div className="flex items-center gap-2 font-bold text-xl text-blue-600">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <span>Connectors</span>
          </div>
          
          {/* Right Navigation */}
          <div className="flex items-center gap-4">
            {!session ? (
               // Case A: 비로그인
              <>
                <Button asChild variant="ghost" className="text-base font-medium">
                  <Link href="/login">로그인</Link>
                </Button>
                <Button asChild className="text-base font-medium bg-blue-600 hover:bg-blue-700">
                  <Link href="/join-quebon">
                    회원가입
                  </Link>
                </Button>
              </>
            ) : (
              // Case B & B-2: 로그인 됨
              <div className="flex items-center gap-4">
                 <span className="hidden md:inline-block text-sm text-gray-500">
                   환영합니다, {session.user?.name || "회원"}님
                 </span>

                 {connectorStatus === "PENDING" && (
                    <div className="hidden md:flex items-center px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-sm font-medium">
                      <span className="w-2 h-2 rounded-full bg-orange-500 mr-2 animate-pulse"></span>
                      심사 진행 중
                    </div>
                 )}

                 <LogoutButton />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ==================== Notification Banner (Pending) ==================== */}
      {connectorStatus === "PENDING" && (
        <div className="bg-orange-50 border-b border-orange-200 text-orange-800 px-4 py-3 text-center font-medium animate-in slide-in-from-top duration-300">
          📝 현재 커넥터 가입 신청이 접수되어 심사 진행 중입니다. 승인이 완료되면 문자로 안내해 드립니다.
        </div>
      )}

      {/* ==================== Hero Section ==================== */}
      <main className="flex-1">
        <section className="container mx-auto px-4 md:px-6 py-24 space-y-10 text-center lg:py-32">
          <div className="space-y-6 max-w-3xl mx-auto">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl text-slate-900">
              세상을 연결하는 힘,<br/>
              <span className="text-blue-600">Connectors</span>가 되어주세요
            </h1>
            <p className="mx-auto text-lg text-gray-600 md:text-xl leading-relaxed">
              당신의 영향력이 가치를 만들고, 그 가치가 다시 수익으로 돌아옵니다.<br className="hidden sm:block"/>
              투명한 보상 시스템과 함께 성장하는 네트워크 마케팅의 새로운 기준을 경험하세요.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
            {/* Action Buttons based on State */}
            {!session ? (
              // Case A: 비로그인
              <>
                <Button asChild size="lg" variant="outline" className="h-14 px-8 text-lg border-2">
                  <Link href="/login">이미 회원이신가요? 로그인</Link>
                </Button>
                <Button asChild size="lg" className="h-14 px-8 text-lg bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all">
                  <Link href="/join-quebon">먼저 깨봉 회원이 되어주세요</Link>
                </Button>
              </>
            ) : connectorStatus === "NONE" || connectorStatus === "REJECTED" ? (
              // Case B: 로그인됨, 미신청 (또는 거절됨) -> 신청 유도
               <Button asChild size="lg" className="h-14 px-10 text-lg bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all animate-bounce-slow">
                  <Link href="/connector/apply">
                    커넥터 가입 신청하기
                    <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
                  </Link>
               </Button>
            ) : connectorStatus === "PENDING" ? (
              // Case B-2: 신청중 -> 대기 안내
              <Button disabled size="lg" className="h-14 px-10 text-lg bg-gray-100 text-gray-500 border border-gray-200 cursor-not-allowed">
                 승인 대기 중입니다...
              </Button>
            ) : null /* APPROVED는 이미 리다이렉트 됨 */}
          </div>
        </section>

        {/* ==================== Benefits / Mission Section ==================== */}
        <section className="bg-slate-50 py-20">
          <div className="container mx-auto px-4 md:px-6">
             <div className="text-center mb-16">
               <h2 className="text-3xl font-bold tracking-tight sm:text-4xl text-slate-900">왜 Connectors인가요?</h2>
               <p className="mt-4 text-lg text-gray-600">우리는 단순한 수익을 넘어, 건강한 네트워크와 가치를 공유합니다.</p>
             </div>

            <div className="grid gap-8 md:grid-cols-3">
              {/* Card 1 */}
              <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 text-center">
                <div className="w-14 h-14 mx-auto bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-6">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">확실한 보상</h3>
                <p className="text-gray-600 leading-relaxed">
                  당신의 활동이 만드는 성과를 투명하게 측정하고, 업계 최고 수준의 보상을 제공합니다.
                </p>
              </div>

              {/* Card 2 */}
              <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 text-center">
                <div className="w-14 h-14 mx-auto bg-green-100 rounded-2xl flex items-center justify-center text-green-600 mb-6">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">커뮤니티와 성장</h3>
                <p className="text-gray-600 leading-relaxed">
                  혼자가 아닙니다. 열정적인 파트너들과 함께 배우고, 성장하며 더 큰 목표를 달성하세요.
                </p>
              </div>

              {/* Card 3 */}
              <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 text-center">
                <div className="w-14 h-14 mx-auto bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-6">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                </div>
                <h3 className="text-xl font-bold mb-3 text-slate-900">가치 있는 사명</h3>
                <p className="text-gray-600 leading-relaxed">
                  좋은 제품을 넘어 건강한 라이프스타일을 전파하는 Connectors만의 특별한 사명감을 느낄 수 있습니다.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      {/* ==================== Footer ==================== */}
      <footer className="bg-white border-t py-12">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-6 px-4">
          <div className="text-center md:text-left">
            <h4 className="font-bold text-lg text-slate-900 mb-2">Connectors</h4>
            <p className="text-sm text-gray-500">
              © 2025 Quebon Connectors. All rights reserved.<br/>
              서울특별시 강남구 테헤란로 123 깨봉빌딩
          </p>
          </div>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link href="#" className="hover:text-blue-600">이용약관</Link>
            <Link href="#" className="hover:text-blue-600">개인정보처리방침</Link>
            <Link href="#" className="hover:text-blue-600">문의하기</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
