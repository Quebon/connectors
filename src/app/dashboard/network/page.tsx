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

async function getNetwork(userId: string) {
  const downlines = await prisma.user.findMany({
    where: { referrerId: userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: {
        select: { downline: true }, // Count their own downline
      },
      commissionLogs: {
        where: { level: 1 }, // Direct commission from them to me? No.
        // We want to see how much volume they generated?
        // For now, just show their join date and sub-network size.
      }
    }
  });
  return downlines;
}

export default async function NetworkPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const downlines = await getNetwork(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
         <h2 className="text-2xl font-bold tracking-tight">My Network</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Direct Partners</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Joined Date</TableHead>
                <TableHead>Team Size</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {downlines.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name || "N/A"}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>{user._count.downline}</TableCell>
                </TableRow>
              ))}
              {downlines.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No partners found. Share your referral code!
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

