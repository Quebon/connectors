import { PrismaClient, Role, ConnectorStatus, CommissionType, PayoutStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// 한국 이름 샘플
const koreanNames = [
  "김민준", "이서윤", "박도윤", "최서준", "정지우",
  "강시우", "조연우", "윤하준", "장예준", "임은우",
  "한지호", "오서진", "신도현", "권수아", "송지민",
  "안채원", "배현수", "홍지안", "황서연", "허준서"
];

// 은행 목록
const banks = [
  "KB국민은행", "신한은행", "우리은행", "하나은행", "농협은행",
  "기업은행", "카카오뱅크", "토스뱅크", "SC제일은행", "대구은행"
];

// 랜덤 계좌번호 생성
function generateAccountNumber(): string {
  return `${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 900000 + 100000)}-${Math.floor(Math.random() * 90000 + 10000)}`;
}

// 랜덤 날짜 생성 (최근 N일 이내)
function randomDate(daysAgo: number): Date {
  const now = new Date();
  const past = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return new Date(past.getTime() + Math.random() * (now.getTime() - past.getTime()));
}

async function main() {
  console.log("🌱 데이터베이스 시딩 시작...\n");

  const hashedPassword = await bcrypt.hash("12341234", 10);

  // ============================================
  // 1. 커미션 규칙 생성
  // ============================================
  console.log("📋 커미션 규칙 생성 중...");
  const rules = [
    { level: 1, rate: 10.0 },  // 직접 추천: 10%
    { level: 2, rate: 5.0 },   // 2단계: 5%
    { level: 3, rate: 2.0 },   // 3단계: 2%
  ];

  for (const rule of rules) {
    await prisma.commissionRule.upsert({
      where: { level: rule.level },
      update: { rate: rule.rate },
      create: rule,
    });
  }
  console.log(`✅ ${rules.length}개의 커미션 규칙 생성 완료\n`);

  // ============================================
  // 2. 관리자 계정 생성
  // ============================================
  console.log("👤 관리자 계정 생성 중...");
  const admin = await prisma.user.upsert({
    where: { email: "connector@quebon.com" },
    update: {},
    create: {
      email: "connector@quebon.com",
      name: "관리자",
      password: hashedPassword,
      role: Role.ADMIN,
      connectorStatus: ConnectorStatus.APPROVED,
      referralCode: "ADMIN001",
      bankName: "KB국민은행",
      accountNumber: "123-456789-12345",
    },
  });
  console.log(`✅ 관리자 생성: ${admin.email}\n`);

  // ============================================
  // 3. 최상위 커넥터들 생성 (레벨 1)
  // ============================================
  console.log("🎯 최상위 커넥터 생성 중...");
  const topConnectors = [];
  for (let i = 0; i < 5; i++) {
    const connector = await prisma.user.create({
      data: {
        email: `top${i + 1}@example.com`,
        name: koreanNames[i],
        password: hashedPassword,
        role: Role.USER,
        connectorStatus: ConnectorStatus.APPROVED,
        referralCode: `TOP${String(i + 1).padStart(3, '0')}`,
        bankName: banks[i % banks.length],
        accountNumber: generateAccountNumber(),
        referrerId: admin.id,
        createdAt: randomDate(90),
      },
    });
    topConnectors.push(connector);
  }
  console.log(`✅ ${topConnectors.length}개의 최상위 커넥터 생성\n`);

  // ============================================
  // 4. 2단계 커넥터들 생성
  // ============================================
  console.log("🎯 2단계 커넥터 생성 중...");
  const level2Connectors = [];
  for (let i = 0; i < topConnectors.length; i++) {
    // 각 최상위 커넥터마다 2-3명의 하위 커넥터
    const numSubConnectors = Math.floor(Math.random() * 2) + 2;
    for (let j = 0; j < numSubConnectors; j++) {
      const index = i * 3 + j;
      if (index >= koreanNames.length) break;
      
      const connector = await prisma.user.create({
        data: {
          email: `level2-${i + 1}-${j + 1}@example.com`,
          name: koreanNames[5 + index] || `커넥터 ${index}`,
          password: hashedPassword,
          role: Role.USER,
          connectorStatus: ConnectorStatus.APPROVED,
          referralCode: `L2${String(index + 1).padStart(4, '0')}`,
          bankName: banks[(5 + index) % banks.length],
          accountNumber: generateAccountNumber(),
          referrerId: topConnectors[i].id,
          createdAt: randomDate(60),
        },
      });
      level2Connectors.push(connector);
    }
  }
  console.log(`✅ ${level2Connectors.length}개의 2단계 커넥터 생성\n`);

  // ============================================
  // 5. 3단계 커넥터들 생성
  // ============================================
  console.log("🎯 3단계 커넥터 생성 중...");
  const level3Connectors = [];
  for (let i = 0; i < Math.min(5, level2Connectors.length); i++) {
    const numSubConnectors = Math.floor(Math.random() * 2) + 1;
    for (let j = 0; j < numSubConnectors; j++) {
      const connector = await prisma.user.create({
        data: {
          email: `level3-${i + 1}-${j + 1}@example.com`,
          name: `커넥터 3-${i + 1}-${j + 1}`,
          password: hashedPassword,
          role: Role.USER,
          connectorStatus: ConnectorStatus.APPROVED,
          referralCode: `L3${String(i * 2 + j + 1).padStart(4, '0')}`,
          bankName: banks[i % banks.length],
          accountNumber: generateAccountNumber(),
          referrerId: level2Connectors[i].id,
          createdAt: randomDate(30),
        },
      });
      level3Connectors.push(connector);
    }
  }
  console.log(`✅ ${level3Connectors.length}개의 3단계 커넥터 생성\n`);

  // ============================================
  // 6. 승인 대기 중인 커넥터들
  // ============================================
  console.log("⏳ 승인 대기 커넥터 생성 중...");
  const pendingConnectors = [];
  for (let i = 0; i < 3; i++) {
    const connector = await prisma.user.create({
      data: {
        email: `pending${i + 1}@example.com`,
        name: `대기자 ${i + 1}`,
        password: hashedPassword,
        role: Role.USER,
        connectorStatus: ConnectorStatus.PENDING,
        bankName: banks[i % banks.length],
        accountNumber: generateAccountNumber(),
        referrerId: topConnectors[i % topConnectors.length].id,
        createdAt: randomDate(7),
      },
    });
    pendingConnectors.push(connector);
  }
  console.log(`✅ ${pendingConnectors.length}개의 승인 대기 커넥터 생성\n`);

  // ============================================
  // 7. 커미션 로그 생성 (실제 주문 시뮬레이션)
  // ============================================
  console.log("💰 커미션 로그 생성 중...");
  const allConnectors = [...topConnectors, ...level2Connectors, ...level3Connectors];
  let totalCommissionLogs = 0;

  // 각 커넥터에 대해 주문 생성
  for (const connector of allConnectors) {
    const numOrders = Math.floor(Math.random() * 8) + 3; // 3-10개 주문

    for (let i = 0; i < numOrders; i++) {
      const orderAmount = Math.floor(Math.random() * 500000) + 50000; // 5만원 ~ 55만원
      const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const createdAt = randomDate(60);

      // 직접 커미션 (본인)
      await prisma.commissionLog.create({
        data: {
          amount: orderAmount * 0.10, // 10%
          level: 1,
          type: CommissionType.DIRECT,
          sourceOrderId: orderId,
          sourceOrderAmt: orderAmount,
          description: `${connector.name}님의 직접 주문`,
          userId: connector.id,
          createdAt,
        },
      });
      totalCommissionLogs++;

      // 추천인에게 오버라이드 커미션
      if (connector.referrerId) {
        const referrer = await prisma.user.findUnique({
          where: { id: connector.referrerId },
          include: { referrer: true },
        });

        if (referrer && referrer.role !== Role.ADMIN) {
          await prisma.commissionLog.create({
            data: {
              amount: orderAmount * 0.05, // 5%
              level: 2,
              type: CommissionType.OVERRIDE,
              sourceOrderId: orderId,
              sourceOrderAmt: orderAmount,
              description: `${connector.name}님의 주문에서 발생한 2단계 커미션`,
              userId: referrer.id,
              createdAt,
            },
          });
          totalCommissionLogs++;

          // 2단계 추천인에게도 커미션
          if (referrer.referrerId) {
            const referrer2 = await prisma.user.findUnique({
              where: { id: referrer.referrerId },
            });

            if (referrer2 && referrer2.role !== Role.ADMIN) {
              await prisma.commissionLog.create({
                data: {
                  amount: orderAmount * 0.02, // 2%
                  level: 3,
                  type: CommissionType.OVERRIDE,
                  sourceOrderId: orderId,
                  sourceOrderAmt: orderAmount,
                  description: `${connector.name}님의 주문에서 발생한 3단계 커미션`,
                  userId: referrer2.id,
                  createdAt,
                },
              });
              totalCommissionLogs++;
            }
          }
        }
      }
    }
  }
  console.log(`✅ ${totalCommissionLogs}개의 커미션 로그 생성\n`);

  // ============================================
  // 8. 지급 요청 생성
  // ============================================
  console.log("💳 지급 요청 생성 중...");
  let payoutCount = 0;

  // 상위 커넥터들의 지급 요청
  for (let i = 0; i < 5; i++) {
    const connector = allConnectors[i];
    
    // 완료된 지급
    await prisma.payout.create({
      data: {
        amount: Math.floor(Math.random() * 500000) + 100000,
        status: PayoutStatus.PAID,
        userId: connector.id,
        requestedAt: randomDate(45),
        processedAt: randomDate(30),
        note: "정상 처리 완료",
      },
    });
    payoutCount++;

    // 승인된 지급
    if (i < 3) {
      await prisma.payout.create({
        data: {
          amount: Math.floor(Math.random() * 300000) + 100000,
          status: PayoutStatus.APPROVED,
          userId: connector.id,
          requestedAt: randomDate(15),
          processedAt: randomDate(10),
          note: "승인 완료, 지급 예정",
        },
      });
      payoutCount++;
    }
  }

  // 대기 중인 지급 요청
  for (let i = 0; i < 4; i++) {
    const connector = allConnectors[i + 5];
    await prisma.payout.create({
      data: {
        amount: Math.floor(Math.random() * 200000) + 50000,
        status: PayoutStatus.PENDING,
        userId: connector.id,
        requestedAt: randomDate(7),
      },
    });
    payoutCount++;
  }

  // 거부된 지급 요청
  await prisma.payout.create({
    data: {
      amount: 30000,
      status: PayoutStatus.REJECTED,
      userId: allConnectors[0].id,
      requestedAt: randomDate(20),
      processedAt: randomDate(18),
      note: "최소 금액 미달 (5만원 이상)",
    },
  });
  payoutCount++;

  console.log(`✅ ${payoutCount}개의 지급 요청 생성\n`);

  // ============================================
  // 9. 웹훅 이벤트 생성
  // ============================================
  console.log("🔔 웹훅 이벤트 생성 중...");
  const webhookEvents = [];

  // 처리된 웹훅들
  for (let i = 0; i < 20; i++) {
    await prisma.webhookEvent.create({
      data: {
        source: "quebon-store",
        payload: {
          orderId: `ORD-${Date.now()}-${i}`,
          amount: Math.floor(Math.random() * 500000) + 50000,
          connectorCode: topConnectors[i % topConnectors.length].referralCode,
          customerName: koreanNames[i % koreanNames.length],
          items: [
            { name: "상품 A", quantity: 1, price: 100000 },
            { name: "상품 B", quantity: 2, price: 50000 },
          ],
        },
        processed: true,
        createdAt: randomDate(60),
      },
    });
    webhookEvents.push(`processed-${i}`);
  }

  // 처리 대기 웹훅
  for (let i = 0; i < 3; i++) {
    await prisma.webhookEvent.create({
      data: {
        source: "quebon-store",
        payload: {
          orderId: `ORD-PENDING-${i}`,
          amount: Math.floor(Math.random() * 300000) + 50000,
          connectorCode: topConnectors[i % topConnectors.length].referralCode,
        },
        processed: false,
        createdAt: randomDate(1),
      },
    });
    webhookEvents.push(`pending-${i}`);
  }

  // 에러 발생한 웹훅
  await prisma.webhookEvent.create({
    data: {
      source: "quebon-store",
      payload: {
        orderId: "ORD-ERROR-001",
        amount: 150000,
        connectorCode: "INVALID_CODE",
      },
      processed: false,
      error: "커넥터 코드를 찾을 수 없습니다: INVALID_CODE",
      createdAt: randomDate(5),
    },
  });
  webhookEvents.push("error-1");

  console.log(`✅ ${webhookEvents.length}개의 웹훅 이벤트 생성\n`);

  // ============================================
  // 10. 통계 출력
  // ============================================
  console.log("📊 데이터베이스 통계");
  console.log("=".repeat(50));
  
  const totalUsers = await prisma.user.count();
  const totalAdmins = await prisma.user.count({ where: { role: Role.ADMIN } });
  const approvedConnectors = await prisma.user.count({ 
    where: { connectorStatus: ConnectorStatus.APPROVED, role: Role.USER } 
  });
  const pendingConnectorsCount = await prisma.user.count({ 
    where: { connectorStatus: ConnectorStatus.PENDING } 
  });
  const totalCommissions = await prisma.commissionLog.count();
  const totalCommissionAmount = await prisma.commissionLog.aggregate({
    _sum: { amount: true },
  });
  const totalPayouts = await prisma.payout.count();
  const totalPayoutAmount = await prisma.payout.aggregate({
    where: { status: PayoutStatus.PAID },
    _sum: { amount: true },
  });
  const totalWebhooks = await prisma.webhookEvent.count();
  const processedWebhooks = await prisma.webhookEvent.count({ where: { processed: true } });

  console.log(`👥 총 사용자: ${totalUsers}명`);
  console.log(`   - 관리자: ${totalAdmins}명`);
  console.log(`   - 승인된 커넥터: ${approvedConnectors}명`);
  console.log(`   - 승인 대기: ${pendingConnectorsCount}명`);
  console.log(`\n💰 커미션`);
  console.log(`   - 총 로그: ${totalCommissions}건`);
  console.log(`   - 총 금액: ${(totalCommissionAmount._sum.amount || 0).toLocaleString('ko-KR')}원`);
  console.log(`\n💳 지급`);
  console.log(`   - 총 요청: ${totalPayouts}건`);
  console.log(`   - 지급 완료 금액: ${(totalPayoutAmount._sum.amount || 0).toLocaleString('ko-KR')}원`);
  console.log(`\n🔔 웹훅`);
  console.log(`   - 총 이벤트: ${totalWebhooks}건`);
  console.log(`   - 처리 완료: ${processedWebhooks}건`);
  console.log("=".repeat(50));
  console.log("\n✨ 시딩 완료!\n");
  console.log("🔑 테스트 계정:");
  console.log("   이메일: connector@quebon.com");
  console.log("   비밀번호: 12341234");
  console.log("   역할: 관리자\n");
  console.log("   이메일: top1@example.com ~ top5@example.com");
  console.log("   비밀번호: 12341234");
  console.log("   역할: 커넥터\n");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

