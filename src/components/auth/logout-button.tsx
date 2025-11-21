"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  return (
    <Button 
      variant="ghost" 
      onClick={() => signOut({ callbackUrl: "/" })}
      className="text-gray-500 hover:text-gray-900"
    >
      로그아웃
    </Button>
  );
}

