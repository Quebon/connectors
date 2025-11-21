import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { DollarSign, Users, Activity } from "lucide-react";

async function getStats(userId: string) {
  const totalEarnings = await prisma.commissionLog.aggregate({
    where: { userId },
    _sum: { amount: true },
  });

  const networkSize = await prisma.user.count({
    where: { referrerId: userId }, // Direct referrals only for now, ideally recursive count
  });
  
  // For simple MVP, just direct referrals or we can do a recursive count if needed later.

  const recentLogs = await prisma.commissionLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return {
    totalEarnings: totalEarnings._sum.amount || 0,
    networkSize,
    recentLogs,
  };
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const stats = await getStats(session.user.id);

  return (
    <>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${stats.totalEarnings.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Lifetime commissions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Direct Network</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.networkSize}</div>
            <p className="text-xs text-muted-foreground">
              Directly sponsored connectors
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Active</div>
            <p className="text-xs text-muted-foreground">
              Account is in good standing
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Earnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {stats.recentLogs.map((log) => (
                <div key={log.id} className="flex items-center">
                  <div className="ml-4 space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {log.description || "Commission"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="ml-auto font-medium">
                    +${log.amount.toFixed(2)}
                  </div>
                </div>
              ))}
              {stats.recentLogs.length === 0 && (
                 <p className="text-sm text-muted-foreground">No earnings yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

