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
    take: 30,
  });

  // Group logs by month
  const logsByMonth = recentLogs.reduce((acc, log) => {
    const date = new Date(log.createdAt);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' });

    if (!acc[monthKey]) {
      acc[monthKey] = {
        label: monthLabel,
        logs: [],
        total: 0,
      };
    }

    acc[monthKey].logs.push(log);
    acc[monthKey].total += log.amount;

    return acc;
  }, {} as Record<string, { label: string; logs: typeof recentLogs; total: number }>);

  return {
    totalEarnings: totalEarnings._sum.amount || 0,
    networkSize,
    recentLogs,
    logsByMonth,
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
            <div className="space-y-6">
              {Object.entries(stats.logsByMonth).map(([monthKey, monthData]) => (
                <div key={monthKey} className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h3 className="text-sm font-semibold text-muted-foreground">
                      {monthData.label}
                    </h3>
                    <span className="text-sm font-semibold">
                      ${monthData.total.toFixed(2)}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {monthData.logs.map((log) => (
                      <div key={log.id} className="flex items-center">
                        <div className="ml-4 space-y-1">
                          <p className="text-sm font-medium leading-none">
                            {log.description || "Commission"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(log.createdAt).toLocaleDateString('ko-KR')}
                          </p>
                        </div>
                        <div className="ml-auto font-medium text-green-600">
                          +${log.amount.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {Object.keys(stats.logsByMonth).length === 0 && (
                <p className="text-sm text-muted-foreground">No earnings yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

