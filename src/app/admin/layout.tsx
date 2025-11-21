import { auth } from "@/auth";
import { AdminSidebar } from "@/components/dashboard/admin-sidebar";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  
  console.log("AdminLayout Session Check:", {
    email: session?.user?.email,
    role: session?.user?.role,
    expected: Role.ADMIN
  });

  if (!session || session.user.role !== "ADMIN") { // 문자열 비교로 변경하여 더 안전하게
    console.log("Access denied: Not an admin");
    redirect("/"); 
  }

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:block">
         <AdminSidebar />
      </div>
      <main className="flex-1 overflow-y-auto bg-muted/10 p-8">
        <div className="mx-auto max-w-5xl space-y-8">
            {children}
        </div>
      </main>
    </div>
  );
}
