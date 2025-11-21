#!/bin/bash

echo "🛑 Quebon Connectors 종료 중..."
echo ""

# 1. 포트 3010에서 실행 중인 프로세스 찾기
if lsof -i :3010 > /dev/null 2>&1; then
    echo "📍 포트 3010에서 실행 중인 프로세스 발견"
    
    # PID 가져오기
    PIDS=$(lsof -i :3010 | grep LISTEN | awk '{print $2}' | sort -u)
    
    if [ -n "$PIDS" ]; then
        echo "   종료할 프로세스: $PIDS"
        echo "$PIDS" | xargs kill -9 2>/dev/null
        
        # 종료 확인
        sleep 1
        if lsof -i :3010 > /dev/null 2>&1; then
            echo "❌ 프로세스 종료 실패"
            echo "   수동으로 종료해주세요: lsof -i :3010"
            exit 1
        else
            echo "✅ 서버가 성공적으로 종료되었습니다."
        fi
    else
        echo "⚠️  실행 중인 프로세스를 찾을 수 없습니다."
    fi
else
    echo "ℹ️  포트 3010에서 실행 중인 프로세스가 없습니다."
    echo "   서버가 이미 종료되어 있습니다."
fi

echo ""
echo "✨ 종료 완료"

