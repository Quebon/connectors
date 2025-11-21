import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const JoinSchema = z.object({
  name: z.string().min(1, "이름을 입력해주세요"),
  bankName: z.string().min(1, "은행명을 입력해주세요"),
  accountNumber: z.string().min(1, "계좌번호를 입력해주세요"),
});

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = JoinSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "입력 정보가 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const { name, bankName, accountNumber } = validation.data;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
        return NextResponse.json(
            { error: "사용자를 찾을 수 없습니다." },
            { status: 404 }
        );
    }

    if (user.connectorStatus === "APPROVED") {
        return NextResponse.json(
            { error: "이미 커넥터입니다." },
            { status: 400 }
        );
    }

    if (user.connectorStatus === "PENDING") {
      return NextResponse.json(
            { error: "이미 신청 중입니다." },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: name, // Update name if provided/changed
        bankName,
        accountNumber,
        connectorStatus: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
    });

  } catch (error) {
    console.error("Join Connector Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
