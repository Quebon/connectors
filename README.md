# Connectors Platform

A Next.js application for managing network marketing connectors, commissions, and hierarchies.

## Tech Stack
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Database**: MySQL (via Prisma ORM)
- **Auth**: NextAuth.js v5
- **Styling**: Tailwind CSS + Shadcn/UI

## Getting Started

1. **Environment Setup**
   Ensure your `.env` file is configured:
   ```env
   DATABASE_URL="mysql://root:password@localhost:3306/connectors"
   NEXTAUTH_SECRET="your-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   WEBHOOK_SECRET="quebon-secret-123"
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Database Setup**
   Start the local MySQL container:
   ```bash
   docker compose up -d
   ```
   Run migrations and seed data (Admin user):
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

## Features

### 1. Authentication & Roles
- **Admin**: `connector@quebon.com` / `12341234` (from seed)
- **Connectors**: Register via `/register` using a Sponsor's Referral Code.

### Test Accounts (from seed data)
All test accounts use password: `12341234`

#### 커넥터 계정 (데이터 포함)
- **최상위 커넥터**: `top1@example.com` ~ `top5@example.com`
- **2단계 커넥터**: `level2-1-1@example.com`, `level2-1-2@example.com` 등
- **3단계 커넥터**: `level3-1-1@example.com`, `level3-1-2@example.com` 등

#### 승인 대기 커넥터
- `pending1@example.com`
- `pending2@example.com`
- `pending3@example.com`

> 💡 **참고**: 각 커넥터는 3~10개의 주문 데이터와 커미션 로그를 가지고 있습니다. 최상위 커넥터(top1~5)가 가장 많은 데이터를 보유하고 있습니다.

### 2. Webhook Integration
To trigger a commission calculation from the external system (Quebon), send a POST request:

**Endpoint**: `POST /api/webhook/order`
**Headers**: `x-webhook-secret: quebon-secret-123`
**Body**:
```json
{
  "orderId": "ORDER_123",
  "amount": 1000.00,
  "connectorCode": "SPONSOR_CODE"
}
```

### 3. Commission Rules
- Default rules seeded:
  - Level 1: 10%
  - Level 2: 5%
  - Level 3: 2%
- Admins can view rules in the Dashboard.

## Directory Structure
- `src/app`: App Router pages
- `src/components`: UI components
- `src/lib`: Utilities (Prisma, Utils)
- `prisma`: Database schema and seed script
