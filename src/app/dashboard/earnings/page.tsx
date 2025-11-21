import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

async function getEarnings(userId: string) {
  const logs = await prisma.commissionLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return logs;
}

export default async function EarningsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const logs = await getEarnings(session.user.id);

  return (
    <div className="space-y-6">
       <div className="flex items-center justify-between">
         <h2 className="text-2xl font-bold tracking-tight">Earnings History</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Commission Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Order ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{new Date(log.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>{log.description}</TableCell>
                  <TableCell className="font-mono text-xs">{log.sourceOrderId}</TableCell>
                  <TableCell>
                    <Badge variant={log.type === "DIRECT" ? "default" : "secondary"}>
                      {log.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${log.amount.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No earnings yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

