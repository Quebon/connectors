#!/bin/bash

echo "🚀 Quebon Connectors 시작 중..."
echo ""

# 0. Node.js 환경 설정 (리부트 후 대비)
echo "⚙️  환경 설정 중..."
export PATH="/opt/homebrew/bin:$PATH"
echo "✅ Node.js 경로 설정 완료"

# Docker MySQL 컨테이너 시작 (리부트 후 중지되어 있을 수 있음)
echo "🐳 Docker MySQL 컨테이너 확인 중..."
if ! docker ps | grep -q connectors-mysql; then
    echo "   MySQL 컨테이너를 시작합니다..."
    docker compose up -d
    if [ $? -eq 0 ]; then
        echo "✅ MySQL 컨테이너 시작 완료"
        echo "   잠시 대기 중... (MySQL 초기화)"
        sleep 5
    else
        echo "⚠️  Docker 시작 실패. 수동으로 확인이 필요할 수 있습니다."
    fi
else
    echo "✅ MySQL 컨테이너 실행 중"
fi
echo ""

# 1. 환경 변수 확인
if [ ! -f .env ]; then
    echo "❌ .env 파일이 없습니다."
    echo "   .env.example을 복사하여 .env 파일을 생성해주세요."
    exit 1
fi

echo "✅ 환경 변수 확인 완료"

# 2. MySQL 연결 확인
echo "📊 데이터베이스 연결 확인 중..."
if ! npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
    echo "⚠️  데이터베이스 연결 실패"
    echo "   MySQL이 실행 중인지 확인해주세요:"
    echo "   - macOS: brew services start mysql"
    echo "   - Linux: sudo systemctl start mysql"
    echo "   또는 docker-compose.yml을 사용하는 경우:"
    echo "   - docker-compose up -d"
    echo ""
    read -p "계속하시겠습니까? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo "✅ 데이터베이스 연결 완료"
fi

# 3. Node 모듈 설치 확인
if [ ! -d "node_modules" ]; then
    echo "📦 의존성 패키지 설치 중..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ npm install 실패"
        exit 1
    fi
    echo "✅ 패키지 설치 완료"
else
    echo "✅ Node 모듈 확인 완료"
fi

# 4. Prisma Client 생성
echo "🔧 Prisma Client 생성 중..."
npx prisma generate > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "❌ Prisma Client 생성 실패"
    exit 1
fi
echo "✅ Prisma Client 생성 완료"

# 5. 데이터베이스 마이그레이션 확인
echo "🔄 데이터베이스 마이그레이션 확인 중..."
npx prisma migrate status > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "⚠️  마이그레이션이 필요합니다."
    read -p "마이그레이션을 실행하시겠습니까? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        npx prisma migrate deploy
        if [ $? -ne 0 ]; then
            echo "❌ 마이그레이션 실패"
            exit 1
        fi
        echo "✅ 마이그레이션 완료"
    fi
else
    echo "✅ 데이터베이스 스키마 최신 상태"
fi

# 6. 이미 실행 중인 프로세스 확인 및 종료
if lsof -i :3010 > /dev/null 2>&1; then
    echo "⚠️  포트 3010이 이미 사용 중입니다."
    echo "   기존 프로세스를 종료합니다..."
    lsof -i :3010 | grep LISTEN | awk '{print $2}' | xargs kill -9 2>/dev/null
    sleep 2
    echo "✅ 기존 프로세스 종료 완료"
fi

# 7. 개발 서버 시작
echo ""
echo "🎉 개발 서버를 시작합니다..."
echo "   URL: http://localhost:3010"
echo ""
echo "   종료하려면 Ctrl+C를 누르거나 ./stop.sh를 실행하세요."
echo ""

npm run dev

