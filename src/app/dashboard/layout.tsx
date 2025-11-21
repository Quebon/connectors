import { auth } from "@/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  
  if (!session?.user?.email) {
    redirect("/login");
  }

  // 커넥터 상태 확인
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { connectorStatus: true }
  });

  if (!user || user.connectorStatus !== "APPROVED") {
    // 커넥터가 아니면 메인 페이지로 이동하여 신청 안내를 받도록 함
    redirect("/");
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-muted/10 p-8">
        <div className="mx-auto max-w-5xl space-y-8">
            {children}
        </div>
      </main>
    </div>
  );
}
