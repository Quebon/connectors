import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

async function getUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { referrer: true },
  });
}

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await getUser(session.user.id);
  if (!user) return null;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Profile</h2>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Name</Label>
            <Input value={user.name || ""} readOnly />
          </div>
          <div className="grid gap-2">
            <Label>Email</Label>
            <Input value={user.email} readOnly />
          </div>
          <div className="grid gap-2">
             <Label>My Referral Code</Label>
             <div className="flex items-center gap-2">
                <Input value={user.referralCode || ""} readOnly className="font-mono font-bold" />
             </div>
             <p className="text-xs text-muted-foreground">Share this code with new connectors.</p>
          </div>
        </CardContent>
      </Card>

       <Card>
        <CardHeader>
          <CardTitle>Sponsor Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Referrer</Label>
            <Input value={user.referrer?.name || user.referrer?.email || "N/A"} readOnly />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

