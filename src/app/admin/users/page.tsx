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
import { UserActions } from "./user-actions";

async function getPendingUsers() {
  return prisma.user.findMany({
    where: { connectorStatus: "PENDING" },
    orderBy: { updatedAt: "desc" },
  });
}

async function getApprovedUsers() {
  return prisma.user.findMany({
    where: { connectorStatus: "APPROVED" },
    orderBy: { createdAt: "desc" },
    include: { referrer: true },
  });
}

export default async function AdminUsersPage() {
  const pendingUsers = await getPendingUsers();
  const approvedUsers = await getApprovedUsers();

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold tracking-tight">회원 관리</h2>
      </div>

      {/* 신청 대기 목록 */}
      <Card className="border-orange-200 bg-orange-50/30">
        <CardHeader>
          <CardTitle className="text-orange-800 flex items-center gap-2">
            📌 승인 대기 목록
            <Badge variant="secondary" className="ml-2 bg-orange-100 text-orange-800">
              {pendingUsers.length}명
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">대기 중인 신청이 없습니다.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>이름</TableHead>
                  <TableHead>이메일</TableHead>
                  <TableHead>은행명</TableHead>
                  <TableHead>계좌번호</TableHead>
                  <TableHead>신청일</TableHead>
                  <TableHead>관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingUsers.map((user) => (
                  <TableRow key={user.id} className="bg-white">
                    <TableCell className="font-medium">{user.name || "N/A"}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.bankName || "-"}</TableCell>
                    <TableCell>{user.accountNumber || "-"}</TableCell>
                    <TableCell>{new Date(user.updatedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <UserActions userId={user.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 승인된 커넥터 목록 */}
      <Card>
        <CardHeader>
          <CardTitle>✅ 승인된 커넥터</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>추천인 코드</TableHead>
                <TableHead>스폰서</TableHead>
                <TableHead>가입일</TableHead>
                <TableHead>상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvedUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name || "N/A"}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell className="font-mono font-bold text-primary">{user.referralCode}</TableCell>
                  <TableCell>{user.referrer?.name || user.referrer?.email || "-"}</TableCell>
                  <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      활동중
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
