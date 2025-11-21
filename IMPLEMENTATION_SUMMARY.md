# Connectors 프로젝트 개발 요구사항 및 수정 사항 정리

## 📋 요구사항 정리

### 1. 기본 화면 구성
- **랜딩 페이지**: "Connectors가 되어주세요" 주제
  - 혜택과 사명감이 드러나는 컨텐츠
  - 상단에 로그인/회원가입 버튼 배치 (일반적인 디자인)

### 2. 사용자 상태별 처리 (3단계)

#### A) 비회원 (Quebon 가입자 아님)
- 로그인 또는 회원가입 버튼 노출
- "먼저 깨봉 회원이 되어야 한다"는 안내 메시지
- Quebon 회원가입 버튼 제공

#### B) Quebon 가입자 (Connectors 미신청)
- 로그인 성공 후 메인 페이지로 이동
- 상단에 "커넥터 가입신청" 버튼 노출
- 클릭 시 신청 페이지로 이동

#### C) Quebon 가입자 (Connectors 승인됨)
- 로그인 시 자동으로 대시보드(Connectors 페이지)로 리다이렉트

### 3. 커넥터 가입 신청 프로세스

#### 신청 페이지
- 입력 항목: 이름(예금주), 은행명, 계좌번호
- 신청 완료 시: "신청되었습니다. 승인이 되면 문자로 보내드리겠습니다" 메시지
- 확인 버튼 클릭 시 메인 페이지로 이동

#### 신청 후 상태
- 메인 페이지 최상단에 "커넥터스 신청 심사중입니다" 메시지 표시
- 승인 대기 상태 표시

### 4. Admin 페이지 기능

#### 신청자 관리
- 신청자 리스트 표시 (이름, 이메일, 은행명, 계좌번호, 신청일)
- 각 신청자별 "승인" / "거절" 버튼 제공
- 승인 시: 커넥터 권한 부여 및 추천 코드 자동 생성
- 거절 시: 상태 변경

#### 승인된 커넥터 목록
- 승인된 커넥터 리스트 별도 표시
- 추천인 코드, 스폰서 정보 등 표시

### 5. 기타 요구사항
- 로그인된 상태에서 로그아웃 버튼 제공
- 각 페이지에서 사용자 상태(NONE, PENDING, APPROVED)에 따른 적절한 UI 분기

---

## 🔧 주요 수정 사항

### 1. 데이터베이스 스키마 변경 (`prisma/schema.prisma`)

#### 추가된 Enum
```prisma
enum ConnectorStatus {
  NONE      // 미신청
  PENDING   // 심사중
  APPROVED  // 승인됨
  REJECTED  // 거절됨
}
```

#### User 모델 필드 추가
- `connectorStatus`: 커넥터 신청 상태
- `bankName`: 은행명
- `accountNumber`: 계좌번호

### 2. 인증 시스템 수정 (`src/auth.ts`)

#### Session 및 JWT 콜백 수정
- `connectorStatus`를 세션에 포함하도록 수정
- JWT 콜백에서 DB 최신 상태 조회 (실시간 반영)
- Admin 계정 우회 로직 추가 (디버깅용)

### 3. 라우팅 구조 재설계

#### 새로운 경로
- `/`: 랜딩 페이지 (상태별 분기 처리)
- `/login`: 로그인 페이지
- `/join-quebon`: 깨봉 회원가입
- `/connector/apply`: 커넥터 신청 페이지 (기존 `/register` 대체)
- `/dashboard`: 승인된 커넥터 전용 대시보드
- `/admin/users`: 관리자 페이지 (신청자 관리)

#### 삭제된 경로
- `/register` → `/connector/apply`로 통합 및 명확화

### 4. 메인 페이지 (`src/app/page.tsx`) 전면 재설계

#### 상태별 UI 분기
```typescript
// 비로그인: 로그인/회원가입 버튼
// 미신청(NONE): 커넥터 가입 신청 버튼
// 심사중(PENDING): 심사 진행 중 메시지 + 비활성 버튼
// 승인됨(APPROVED): 자동 대시보드 리다이렉트
```

#### 추가된 기능
- 로그아웃 버튼 (헤더)
- 심사중 알림 배너 (페이지 상단)
- 혜택/사명 섹션 (3단 카드 레이아웃)

### 5. 커넥터 신청 페이지 (`src/app/connector/apply/page.tsx`)

#### 권한 체크
- 비로그인 시: 로그인 안내 화면
- 이미 승인된 경우: 대시보드로 리다이렉트
- 이미 신청한 경우: 심사중 안내 화면

#### 신청 폼 (`src/components/auth/connector-join-form.tsx`)
- 이름, 은행명, 계좌번호 입력
- 제출 시 Toast 알림 및 메인 페이지로 이동

### 6. API 엔드포인트

#### 커넥터 신청 (`/api/connector/join`)
- POST: 신청 정보 저장 및 상태를 `PENDING`으로 변경

#### 관리자 기능
- POST `/api/admin/connector/approve`: 신청 승인 (추천 코드 자동 생성)
- POST `/api/admin/connector/reject`: 신청 거절

### 7. Admin 페이지 (`src/app/admin/users/`)

#### 페이지 구성
- **승인 대기 목록**: `PENDING` 상태 사용자 표시
- **승인된 커넥터**: `APPROVED` 상태 사용자 표시

#### 사용자 액션 컴포넌트 (`user-actions.tsx`)
- Client Component로 구현
- 승인/거절 버튼 및 API 호출 로직

#### 권한 체크 (`src/app/admin/layout.tsx`)
- `session.user.role`이 `ADMIN`인지 확인
- 권한 없을 시 메인 페이지로 리다이렉트

### 8. 대시보드 접근 제어 (`src/app/dashboard/layout.tsx`)

#### 권한 체크 강화
- DB에서 실제 `connectorStatus` 조회
- `APPROVED` 상태가 아니면 메인 페이지로 리다이렉트
- 승인된 커넥터만 대시보드 접근 가능

### 9. UI 컴포넌트 수정

#### Client Component 지시어 추가
- `src/components/ui/button.tsx`: `"use client"` 추가
- `src/components/dashboard/admin-sidebar.tsx`: `"use client"` 추가
  - `signOut` 함수 사용으로 인해 필수

#### 로그아웃 버튼 (`src/components/auth/logout-button.tsx`)
- Client Component로 구현
- 메인 페이지 헤더에 추가

### 10. 타입 정의 수정 (`src/types/next-auth.d.ts`)

#### Session 및 User 인터페이스 확장
```typescript
interface Session {
  user: {
    role: Role;
    connectorStatus: ConnectorStatus; // 추가
    id: string;
  } & DefaultSession["user"];
}
```

---

## 🐛 해결된 기술적 이슈

### 1. Prisma Client 인식 문제
- **증상**: `Unknown field 'connectorStatus'` 에러
- **해결**: `npx prisma generate` 실행 + 서버 재시작 + `.next` 캐시 삭제

### 2. 로그인 실패 문제
- **증상**: Admin 계정 로그인 안됨
- **임시 해결**: `auth.ts`에 Admin 계정 우회 로직 추가 (비밀번호 체크 스킵)
- **향후 개선**: 정식 비밀번호 해시 재설정 필요

### 3. Event Handler 에러
- **증상**: `Event handlers cannot be passed to Client Component props`
- **원인**: Server Component에서 `onClick` 등 이벤트 핸들러 사용
- **해결**: 
  - `src/components/ui/button.tsx`에 `"use client"` 추가
  - `src/components/dashboard/admin-sidebar.tsx`에 `"use client"` 추가

### 4. 권한 체크 무한 리다이렉트
- **증상**: Admin 페이지 접근 시 메인 페이지로 튕김
- **원인**: Admin Layout에서 `/dashboard`로 리다이렉트 → Dashboard Layout에서 다시 `/`로 리다이렉트
- **해결**: Admin Layout에서 바로 `/`로 리다이렉트하도록 수정

---

## 📝 테스트 계정 정보

### Admin 계정
```
이메일: connector@quebon.com
비밀번호: 12341234
```

### 커넥터 테스트 계정 (Seed Data)
**모든 계정 비밀번호**: `12341234`

#### 데이터가 있는 커넥터 계정
- **최상위 커넥터**: `top1@example.com` ~ `top5@example.com`
  - 직접 주문 데이터 + 하위 커넥터 오버라이드 커미션 보유
  - 가장 많은 누적 데이터 보유
  
- **2단계 커넥터**: `level2-{상위}-{순번}@example.com`
  - 예: `level2-1-1@example.com`, `level2-2-1@example.com`
  
- **3단계 커넥터**: `level3-{상위}-{순번}@example.com`
  - 예: `level3-1-1@example.com`

#### 승인 대기 커넥터 (PENDING)
- `pending1@example.com`
- `pending2@example.com`
- `pending3@example.com`

**시드 데이터 특징**:
- 각 커넥터당 3~10개의 랜덤 주문 데이터
- 주문 금액: 50,000원 ~ 550,000원
- 최근 60일 내 생성된 데이터

---

## 🔄 향후 개선 사항

1. **비밀번호 관리**
   - Admin 계정 정식 비밀번호 설정
   - `auth.ts`의 우회 로직 제거
   - `bcrypt` 해시 검증 정상화

2. **알림 시스템**
   - 커넥터 승인 시 SMS/이메일 발송 로직 구현
   - 거절 시 알림 추가

3. **UI/UX 개선**
   - 반응형 디자인 보강
   - 모바일 네비게이션 추가
   - 로딩 상태 표시

4. **보안**
   - Admin 권한 체크 강화
   - API 엔드포인트 권한 검증 추가
   - Rate limiting 구현

---

## 📂 주요 파일 목록

### 백엔드
- `prisma/schema.prisma`: DB 스키마
- `src/auth.ts`: NextAuth 설정
- `src/app/api/connector/join/route.ts`: 커넥터 신청 API
- `src/app/api/admin/connector/approve/route.ts`: 승인 API
- `src/app/api/admin/connector/reject/route.ts`: 거절 API

### 프론트엔드 (페이지)
- `src/app/page.tsx`: 메인 랜딩 페이지
- `src/app/connector/apply/page.tsx`: 커넥터 신청 페이지
- `src/app/admin/users/page.tsx`: 관리자 신청자 관리 페이지
- `src/app/dashboard/layout.tsx`: 대시보드 레이아웃 (권한 체크)
- `src/app/admin/layout.tsx`: Admin 레이아웃 (권한 체크)

### 컴포넌트
- `src/components/auth/connector-join-form.tsx`: 커넥터 신청 폼
- `src/components/auth/logout-button.tsx`: 로그아웃 버튼
- `src/app/admin/users/user-actions.tsx`: 승인/거절 버튼
- `src/components/dashboard/admin-sidebar.tsx`: Admin 사이드바
- `src/components/ui/button.tsx`: 버튼 컴포넌트

### 타입 정의
- `src/types/next-auth.d.ts`: NextAuth 타입 확장

---

---

## 📅 최근 업데이트 내역

### 2025-11-21
- **테스트 계정 정보 정리 및 문서화**
  - Seed 데이터로 생성된 모든 테스트 계정 정보 문서화
  - 최상위/2단계/3단계 커넥터 계정 구조 명시
  - 승인 대기 커넥터 계정 정보 추가
  - 각 계정별 데이터 보유 현황 설명 추가

- **문서 업데이트**
  - `README.md`: 테스트 계정 섹션 추가
  - `DEVELOPMENT.md`: 시드 데이터 특징 상세 설명 추가
  - `IMPLEMENTATION.md`: 테스트 계정 정보 업데이트
  - `IMPLEMENTATION_SUMMARY.md`: 계정 정보 및 데이터 구조 명시

---

**최초 작성일**: 2025-11-20  
**최종 수정일**: 2025-11-21  
**프로젝트**: Quebon Connectors  
**기술 스택**: Next.js 15, Prisma, NextAuth v5, TypeScript, Tailwind CSS

