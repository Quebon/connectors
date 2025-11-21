import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const RejectSchema = z.object({
  userId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
       // return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validation = RejectSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { userId } = validation.data;

    await prisma.user.update({
      where: { id: userId },
      data: {
        connectorStatus: "REJECTED",
      },
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Reject Connector Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

