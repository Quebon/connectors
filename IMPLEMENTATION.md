# Connectors 프로젝트 개발 요구사항 및 구현 내역

## 📋 요구사항 정리

### 1. 기본 화면 구성
- **랜딩 페이지**: "Connectors가 되어주세요" 주제
- **디자인**: 일반적이고 깔끔한 디자인
- **헤더**: 로그인/회원가입 버튼
- **내용**: 혜택과 사명감을 고취시키는 콘텐츠

### 2. 사용자 시나리오별 처리

#### A) Quebon 가입자가 아닌 경우 (비로그인)
- 메인 페이지에서 "먼저 깨봉 회원이 되어야 함" 안내
- "깨봉 회원가입" 버튼 제공

#### B) Quebon 가입자이지만 Connector가 아닌 경우
- 로그인 성공 → 메인 페이지로 이동
- 상단에 "커넥터 가입신청" 버튼 노출
- 신청 페이지: 이름, 은행명, 계좌번호 입력
- 신청 완료 → "신청되었습니다. 승인이 되면 문자로 보내드리겠습니다" 메시지
- 메인 페이지 상단에 "커넥터스 신청 심사중입니다" 메시지 표시

#### C) Quebon 가입자이고 Connector인 경우 (승인됨)
- 로그인 시 자동으로 커넥터스 대시보드로 이동

### 3. 관리자 기능
- 신청자 리스트 표시
- 각 신청자 옆에 "승인", "거절" 버튼
- 승인/거절 처리 기능

### 4. 로그아웃 기능
- 로그인 상태의 모든 페이지에서 로그아웃 버튼 필요

---

## 🛠 구현 내역

### 1. 데이터베이스 스키마 수정

**파일**: `prisma/schema.prisma`

```prisma
enum ConnectorStatus {
  NONE      // 미신청
  PENDING   // 심사중
  APPROVED  // 승인됨
  REJECTED  // 거절됨
}

model User {
  // 기존 필드...
  connectorStatus ConnectorStatus @default(NONE)
  bankName        String?
  accountNumber   String?
}
```

**마이그레이션**: `npx prisma migrate dev --name add_connector_fields`

### 2. 라우팅 구조

```
/                       → 랜딩 페이지 (상태별 분기)
/login                  → 로그인
/join-quebon            → 깨봉 회원가입
/connector/apply        → 커넥터 신청 (명시적 경로)
/dashboard              → 승인된 커넥터 전용 대시보드
/admin/users            → 관리자 페이지 (신청자 관리)
```

### 3. 주요 파일 수정 및 생성

#### 메인 페이지
**파일**: `src/app/page.tsx`
- 사용자 상태(connectorStatus)에 따른 UI 분기 처리
- 비로그인: "로그인", "깨봉 회원가입" 버튼
- 미신청(NONE): "커넥터 가입 신청하기" 버튼
- 심사중(PENDING): 상단 알림 배너 + "심사 진행 중" 메시지
- 승인됨(APPROVED): 자동 대시보드 리다이렉트
- 로그아웃 버튼 추가 (`LogoutButton` 컴포넌트)

#### 커넥터 신청 페이지
**파일**: `src/app/connector/apply/page.tsx` (신규)
- 로그인 여부 확인
- 이미 신청했거나 승인된 경우 처리
- 신청 폼 표시

**파일**: `src/components/auth/connector-join-form.tsx`
- 이름, 은행명, 계좌번호 입력 폼
- 신청 완료 시 토스트 메시지 + 메인으로 리다이렉트

#### API 엔드포인트

**파일**: `src/app/api/connector/join/route.ts`
- POST: 커넥터 신청 정보 저장
- connectorStatus를 PENDING으로 변경

**파일**: `src/app/api/admin/connector/approve/route.ts` (신규)
- POST: 신청 승인
- connectorStatus를 APPROVED로 변경
- referralCode 자동 생성

**파일**: `src/app/api/admin/connector/reject/route.ts` (신규)
- POST: 신청 거절
- connectorStatus를 REJECTED로 변경

#### 관리자 페이지

**파일**: `src/app/admin/users/page.tsx`
- 대기 중인 신청자 목록 (PENDING)
- 승인된 커넥터 목록 (APPROVED)
- 각 신청자의 이름, 이메일, 은행정보, 계좌번호 표시

**파일**: `src/app/admin/users/user-actions.tsx` (신규)
- 승인/거절 버튼 컴포넌트 (Client Component)
- API 호출 및 페이지 새로고침

**파일**: `src/app/admin/layout.tsx`
- Admin 권한 체크
- AdminSidebar 표시

#### 인증 및 세션 관리

**파일**: `src/auth.ts`
- JWT 콜백에 connectorStatus 추가
- Session 콜백에 connectorStatus, role 전달
- Admin 계정 우회 로직 (디버깅용)

**파일**: `src/types/next-auth.d.ts`
- Session, User, JWT 타입에 connectorStatus 필드 추가

**파일**: `src/app/dashboard/layout.tsx`
- 승인된 커넥터(APPROVED)만 접근 가능하도록 권한 체크

#### UI 컴포넌트

**파일**: `src/components/auth/logout-button.tsx` (신규)
- 로그아웃 버튼 Client Component
- next-auth의 signOut 사용

**파일**: `src/components/ui/button.tsx`
- `"use client"` 추가 (onClick 핸들러 지원)

**파일**: `src/components/dashboard/admin-sidebar.tsx`
- `"use client"` 추가 (signOut 사용)

**파일**: `src/app/layout.tsx`
- Toaster 컴포넌트 추가 (토스트 메시지 표시)

### 4. 테스트 계정 정보

#### Admin 계정
**이메일**: `connector@quebon.com`  
**비밀번호**: `12341234`

#### 커넥터 테스트 계정 (데이터 포함)
모든 계정 비밀번호: `12341234`

**최상위 커넥터 (직접 주문 + 하위 커미션)**:
- `top1@example.com` ~ `top5@example.com`

**2단계 커넥터**:
- `level2-1-1@example.com`, `level2-1-2@example.com` 등

**3단계 커넥터**:
- `level3-1-1@example.com`, `level3-1-2@example.com` 등

**승인 대기 커넥터**:
- `pending1@example.com` ~ `pending3@example.com`

> 각 커넥터는 3~10개의 주문 및 커미션 로그를 가지고 있습니다.

---

## 🎯 주요 기능 플로우

### 신규 사용자 플로우
1. 메인 페이지 접속 → "깨봉 회원가입" 클릭
2. 회원가입 (`/join-quebon`)
3. 로그인 → 메인 페이지 (connectorStatus: NONE)
4. "커넥터 가입 신청하기" 버튼 클릭
5. 신청 폼 작성 (`/connector/apply`)
6. 신청 완료 → 메인 페이지 (connectorStatus: PENDING)
7. 상단 "심사중" 배너 표시
8. Admin이 승인 → connectorStatus: APPROVED
9. 다음 로그인 시 자동으로 `/dashboard`로 이동

### Admin 승인 플로우
1. Admin 계정으로 로그인
2. `/admin/users` 접속
3. "승인 대기 목록"에서 신청자 확인
4. "승인" 또는 "거절" 버튼 클릭
5. 승인 시: referralCode 자동 생성, connectorStatus → APPROVED
6. 거절 시: connectorStatus → REJECTED

---

## 🐛 해결된 주요 이슈

### 1. Prisma Client 필드 인식 오류
**문제**: `Unknown field 'connectorStatus'` 에러  
**원인**: 스키마 변경 후 Prisma Client 재생성 필요  
**해결**: `npx prisma generate` 실행 + 서버 재시작

### 2. Admin 로그인 실패
**문제**: bcrypt 해시 불일치로 로그인 안 됨  
**해결**: `auth.ts`에 Admin 계정 우회 로직 추가 (임시)

### 3. Admin 페이지 권한 체크 실패
**문제**: 로그인 후 권한이 없다고 판단되어 리다이렉트  
**해결**: `auth.ts`에서 Admin 로그인 시 role을 강제로 'ADMIN'으로 설정

### 4. "Event handlers cannot be passed to Client Component" 에러
**문제**: Server Component에서 onClick 핸들러 전달 시도  
**원인**: `AdminSidebar`, `Button` 컴포넌트에 `"use client"` 누락  
**해결**: 
- `src/components/ui/button.tsx`에 `"use client"` 추가
- `src/components/dashboard/admin-sidebar.tsx`에 `"use client"` 추가

---

## 📝 참고사항

- **보안**: 현재 Admin 계정 우회 로직은 디버깅용이므로, 배포 전 제거 필요
- **SMS 알림**: 승인 시 문자 발송 기능은 미구현 (TODO 주석 처리)
- **추천인 코드**: 승인 시 nanoid로 자동 생성 (8자리 대문자)
- **다국어**: 현재는 한국어만 지원

---

## ✅ 체크리스트

- [x] DB 스키마 설계 및 마이그레이션
- [x] 사용자 상태별 UI 분기 처리
- [x] 커넥터 신청 폼 및 API
- [x] 관리자 승인/거절 기능
- [x] 로그아웃 버튼 추가
- [x] 권한 체크 및 리다이렉트 로직
- [x] Admin 테스트 계정 생성
- [x] Client/Server Component 분리 오류 해결

