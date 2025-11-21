"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Network, DollarSign, User, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";

const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "My Network",
    url: "/dashboard/network",
    icon: Network,
  },
  {
    title: "Earnings",
    url: "/dashboard/earnings",
    icon: DollarSign,
  },
  {
    title: "Profile",
    url: "/dashboard/profile",
    icon: User,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card px-4 py-6">
      <div className="mb-8 flex items-center gap-2 px-2">
        <div className="h-8 w-8 rounded-full bg-primary" />
        <span className="text-lg font-bold">Connectors</span>
      </div>
      <nav className="flex-1 space-y-2">
        {items.map((item) => (
          <Link key={item.url} href={item.url}>
            <Button
              variant={pathname === item.url ? "secondary" : "ghost"}
              className={cn(
                "w-full justify-start gap-2",
                pathname === item.url && "font-semibold"
              )}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.title}</span>
            </Button>
          </Link>
        ))}
      </nav>
      <div className="border-t pt-4">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="h-4 w-4" />
          <span>Log out</span>
        </Button>
      </div>
    </div>
  );
}
