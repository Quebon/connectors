import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { CommissionType, User } from "@prisma/client";

const WebhookSchema = z.object({
  orderId: z.string(),
  amount: z.number().positive(),
  connectorCode: z.string(),
  items: z.array(z.any()).optional(), // Optional details
});

export async function POST(request: Request) {
  const secret = request.headers.get("x-webhook-secret");
  if (secret !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    
    // Log raw event
    await prisma.webhookEvent.create({
      data: {
        source: "quebon-store",
        payload: body,
      },
    });

    const validation = WebhookSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: validation.error.format() },
        { status: 400 }
      );
    }

    const { orderId, amount, connectorCode } = validation.data;

    // Find the direct referrer (Level 1)
    // We type this explicitly or just let it be inferred, but we will assign it to a generic User variable
    const directConnector = await prisma.user.findUnique({
      where: { referralCode: connectorCode },
      include: { referrer: { include: { referrer: true } } },
    });

    if (!directConnector) {
      return NextResponse.json(
        { message: "Connector not found. No commission calculated." },
        { status: 200 }
      );
    }

    // Check if commission already exists for this order
    const existingLog = await prisma.commissionLog.findFirst({
      where: { sourceOrderId: orderId },
    });

    if (existingLog) {
      return NextResponse.json(
        { message: "Commission already processed for this order." },
        { status: 200 }
      );
    }

    // Get Commission Rules
    const rules = await prisma.commissionRule.findMany();
    const ruleMap = new Map(rules.map((r) => [r.level, r.rate]));

    const commissions = [];
    // We treat currentConnector as the base User type for iteration
    let currentConnector: User | null = directConnector;
    let currentLevel = 1;

    // Loop up the hierarchy (Max 10 levels)
    while (currentConnector && currentLevel <= 10) {
      const rate = ruleMap.get(currentLevel);

      if (rate) {
        const commissionAmount = (amount * rate) / 100;
        if (commissionAmount > 0) {
          commissions.push({
            userId: currentConnector.id,
            amount: commissionAmount,
            level: currentLevel,
            type: currentLevel === 1 ? CommissionType.DIRECT : CommissionType.OVERRIDE,
            sourceOrderId: orderId,
            sourceOrderAmt: amount,
            description: `Commission from order ${orderId} (Level ${currentLevel})`,
          });
        }
      }

      // Move up
      if (currentConnector.referrerId) {
        // Optimization: Use pre-fetched relations for first 2 levels
        if (currentLevel === 1 && directConnector.referrer) {
            currentConnector = directConnector.referrer;
        } else if (currentLevel === 2 && directConnector.referrer?.referrer) {
            currentConnector = directConnector.referrer.referrer;
        } else {
            // Fetch from DB
            currentConnector = await prisma.user.findUnique({
                where: { id: currentConnector.referrerId }
            });
        }
      } else {
        currentConnector = null;
      }
      
      currentLevel++;
    }

    // Batch Insert
    if (commissions.length > 0) {
      await prisma.commissionLog.createMany({
        data: commissions,
      });
    }

    return NextResponse.json({
      success: true,
      processed: commissions.length,
      details: commissions,
    });

  } catch (error) {
    console.error("Webhook Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
