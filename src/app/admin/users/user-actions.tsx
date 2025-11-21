"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface UserActionsProps {
  userId: string;
}

export function UserActions({ userId }: UserActionsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: "approve" | "reject") => {
    if (!confirm(action === "approve" ? "승인하시겠습니까?" : "거절하시겠습니까?")) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/connector/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "작업에 실패했습니다.");
      }

      toast.success(action === "approve" ? "승인되었습니다." : "거절되었습니다.");
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Button 
        size="sm" 
        onClick={() => handleAction("approve")} 
        disabled={isLoading}
        className="bg-green-600 hover:bg-green-700"
      >
        승인
      </Button>
      <Button 
        size="sm" 
        variant="destructive" 
        onClick={() => handleAction("reject")} 
        disabled={isLoading}
      >
        거절
      </Button>
    </div>
  );
}

