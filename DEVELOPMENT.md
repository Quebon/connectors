# Connectors 플랫폼 개발 문서

## 1. 프로젝트 개요
- **프로젝트명**: Connectors (Network Marketing Management System)
- **목적**: 깨봉(Quebon) 서비스와 연동되는 다단계 보상 관리 및 커넥터(마케터) 활동 지원 시스템
- **핵심 기능**:
  - 커넥터 계층(Referrer-Downline) 구조 관리
  - 외부 주문(Webhook) 연동을 통한 실시간 보상 계산
  - 레벨별 차등 보상(Commission) 지급
  - 커넥터 및 관리자용 대시보드 제공

## 2. 개발 요구사항 (Requirements)

### 2.1 비즈니스 로직
- **보상 체계**:
  - **다단계(Multi-level) 보상**: 본인 산하 N단계까지 보상 지급 (기본: 1대 10%, 2대 5%, 3대 2%)
  - **커미션 계산**: 상품 구매 발생 시 상위 스폰서 트리(Tree)를 탐색하여 요율에 따라 자동 적립
- **연동 방식**:
  - **Webhook 기반**: 깨봉 스토어에서 결제 완료 시 `POST /api/webhook/order` 호출
  - **DB 분리**: 커넥터 시스템 독자 DB 사용 (User, CommissionLog 등)

### 2.2 사용자 기능 (Connector)
- **랜딩 페이지 (Landing Page)**:
  - **구성**: 상단에 로그인/회원가입 버튼 배치.
  - **콘텐츠**: '깨봉 Connectors가 되어주세요'를 주제로 사명감, 혜택, 시스템 설명 제공.
- **로그인 및 진입 시나리오**:
  - **A) 깨봉 비회원**: 로그인/가입 시도 시 "먼저 깨봉 회원이 되어야 합니다" 안내 및 깨봉 회원가입 버튼 제공.
  - **B) 깨봉 회원이지만 커넥터 미가입**: 로그인 성공 시 랜딩 페이지로 이동하며, 상단에 **"커넥터 가입하기"** 버튼 활성화.
  - **C) 커넥터 회원**: 로그인 성공 시 대시보드(Connectors Page)로 즉시 이동.
- **회원가입**: 기존 커넥터의 **추천인 코드(Referral Code)** 필수 입력 (계층 구조 강제)
- **대시보드**:
  - 총 수익금, 파트너 수, 최근 활동 요약
  - 내 추천인 코드 확인 및 복사
- **내 네트워크**: 하위 파트너 목록 및 가입일 조회
- **수익 관리**: 일자별/건별 보상 상세 내역 조회 (Direct/Override 구분)

### 2.3 관리자 기능 (Admin)
- **전체 현황**: 총 지급액, 전체 회원 수, 시스템 로그 모니터링
- **회원 관리**: 전체 커넥터 목록 조회 및 스폰서 구조 확인
- **규정 설정**: 레벨별 보상 요율(%) 조회 및 설정 (Seed 데이터로 초기화됨)

## 3. 개발 계획 (Plan)

### 3.1 기술 스택 (Tech Stack)
- **Frontend/Backend**: Next.js 14+ (App Router)
- **Database**: MySQL 8.0
- **ORM**: Prisma
- **Auth**: NextAuth.js v5 (Credentials Provider)
- **Styling**: Tailwind CSS, Shadcn/UI
- **Infra**: Docker (Local DB), AWS (Production DB target)

### 3.2 데이터베이스 스키마 (Schema)
- `User`: 사용자 정보, 계층 구조(`referrerId` Self-relation), 역할(`ADMIN`/`USER`)
- `CommissionRule`: 레벨별 보상 요율 정의
- `CommissionLog`: 보상 발생 내역 (누가, 얼마를, 어떤 주문으로 받았는지)
- `WebhookEvent`: 외부 시스템 수신 로그 (디버깅용)

### 3.3 단계별 구현 순서
1. **프로젝트 셋업**: Next.js, Prisma, Docker 환경 구성
2. **DB 모델링**: 스키마 정의 및 마이그레이션
3. **인증 시스템**: NextAuth 기반 로그인/가입 및 권한 분리
4. **코어 로직**: Webhook 수신 및 재귀적 보상 계산 엔진 구현
5. **UI 구현**: 커넥터용 대시보드 -> 관리자용 대시보드 순차 개발

---

## 4. 개발 완료 내역 (Implementation Status)

### 4.1 구현된 기능 목록
- [x] **시스템 환경**
  - Next.js 프로젝트 생성 및 설정 (Port: 3010)
  - Docker Compose를 이용한 MySQL 8.0 구동
  - Prisma ORM 설정 및 마이그레이션 완료
- [x] **데이터베이스**
  - `User`, `CommissionRule`, `CommissionLog`, `WebhookEvent` 테이블 생성
  - `prisma/seed.ts`를 통한 초기 데이터(관리자, 보상 룰) 적재 완료
- [x] **인증(Auth)**
  - NextAuth v5 연동 완료 (`src/auth.ts`)
  - 이메일/비밀번호 로그인 (`src/components/auth/login-form.tsx`)
  - 추천인 코드 검증 포함 회원가입 (`src/app/api/auth/register/route.ts`)
- [x] **핵심 엔진(Core Engine)**
  - **Webhook API** (`src/app/api/webhook/order/route.ts`):
    - 주문 정보 수신 시 상위 10단계까지 스폰서 추적
    - 레벨별 요율 적용하여 보상금 계산 및 DB 적재
    - 중복 처리 방지 로직 포함
- [x] **사용자 UI (User Dashboard)**
  - 대시보드 메인: 수익금, 네트워크 현황 카드 (`src/app/dashboard/page.tsx`)
  - 내 네트워크: 하위 파트너 리스트 (`src/app/dashboard/network/page.tsx`)
  - 수익 내역: 보상 로그 테이블 (`src/app/dashboard/earnings/page.tsx`)
  - 프로필: 내 정보 및 스폰서 정보 (`src/app/dashboard/profile/page.tsx`)
- [x] **관리자 UI (Admin Dashboard)**
  - 관리자 전용 레이아웃 및 메뉴 (`src/app/admin/layout.tsx`)
  - 전체 통계 및 Webhook 로그 모니터링 (`src/app/admin/page.tsx`)
  - 전체 커넥터 조회 (`src/app/admin/users/page.tsx`)
  - 보상 룰 확인 (`src/app/admin/rules/page.tsx`)

### 4.2 주요 경로 및 계정 정보
- **URL**: `http://localhost:3010`
- **관리자 계정**: `connector@quebon.com` / `12341234`
- **Webhook Endpoint**: `POST http://localhost:3010/api/webhook/order`

### 4.3 테스트 계정 정보 (Seed Data)
모든 테스트 계정의 비밀번호: `12341234`

#### 커넥터 계정 (커미션 데이터 포함)
- **최상위 커넥터** (5개): 
  - `top1@example.com` ~ `top5@example.com`
  - 각각 직접 주문 및 하위 커넥터의 오버라이드 커미션 데이터 보유
  
- **2단계 커넥터**: 
  - `level2-1-1@example.com`, `level2-1-2@example.com`
  - `level2-2-1@example.com`, `level2-2-2@example.com` 등
  - 각 최상위 커넥터마다 2-3명의 하위 커넥터 생성
  
- **3단계 커넥터**: 
  - `level3-1-1@example.com`, `level3-1-2@example.com` 등
  - 2단계 커넥터 산하에 1-2명씩 생성

#### 승인 대기 커넥터 (PENDING 상태)
- `pending1@example.com`
- `pending2@example.com`
- `pending3@example.com`

#### 시드 데이터 특징
- 각 커넥터는 **3~10개의 랜덤 주문 데이터** 보유
- 주문 금액: 5만원 ~ 55만원 범위
- 커미션 규칙: 1단계 10%, 2단계 5%, 3단계 2%
- 최상위 커넥터가 가장 많은 누적 커미션 보유

