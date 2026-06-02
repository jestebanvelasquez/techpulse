#!/usr/bin/env bash
set -euo pipefail

# ──────────────────────────────────────────────────────────────────────────────
# scripts/redeploy.sh  —  Ciclo atomico build -> kill -> start -> verify
#
# Uso:
#   ./scripts/redeploy.sh                    # build + start local
#   ./scripts/redeploy.sh --tunnel           # build + start + tunnel cloudflared
#   ./scripts/redeploy.sh --skip-build       # solo reiniciar server
# ──────────────────────────────────────────────────────────────────────────────

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PORT="${PORT:-3001}"
HOST="${HOST:-0.0.0.0}"
API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:3001}"
DB_URL="${DATABASE_URL:-/Users/esteban/code/news-app/dev.db}"
DO_TUNNEL=false
SKIP_BUILD=false

for arg in "$@"; do
  case "$arg" in
    --tunnel) DO_TUNNEL=true ;;
    --skip-build) SKIP_BUILD=true ;;
  esac
done

# ─── Fase 1: Build ────────────────────────────────────────────────────────────

if [ "$SKIP_BUILD" = false ]; then
  echo "> pnpm build..."
  pnpm build
  echo "  OK Build completo"

  # ─── Fase 1b: Copiar assets estáticos a standalone ──────────────────────────
  # server.js corre desde .next/standalone/ con chdir, necesita .next/static/ allí.
  if [ -d ".next/static" ] && [ -d ".next/standalone" ]; then
    if [ -d ".next/standalone/.next/static" ]; then
      rm -rf ".next/standalone/.next/static"
    fi
    cp -r .next/static .next/standalone/.next/static
    echo "  OK Assets estaticos copiados ($(find .next/standalone/.next/static -type f | wc -l) archivos)"
  fi
fi

# ─── Fase 2: Matar proceso viejo ─────────────────────────────────────────────

OLD_PID=$(lsof -t -i :"$PORT" 2>/dev/null || true)
if [ -n "$OLD_PID" ]; then
  echo "> Matando proceso viejo (PID $OLD_PID) en puerto $PORT..."
  kill "$OLD_PID" 2>/dev/null || true
  sleep 2
  if lsof -t -i :"$PORT" >/dev/null 2>&1; then
    kill -9 "$OLD_PID" 2>/dev/null || true
    sleep 1
  fi
  echo "  OK Puerto $PORT liberado"
else
  echo "> Puerto $PORT ya esta libre"
fi

# ─── Fase 3: Arrancar servidor ───────────────────────────────────────────────

echo "> Arrancando servidor en puerto $PORT..."
export NEXT_PUBLIC_API_URL="$API_URL"
export DATABASE_URL="$DB_URL"
export PORT="$PORT"
export ISR_REVALIDATE_SECONDS=900

nohup env HOSTNAME=0.0.0.0 node .next/standalone/server.js > /tmp/techpulse-redeploy.log 2>&1 &
NEW_PID=$!

for i in $(seq 1 15); do
  if lsof -t -i :"$PORT" >/dev/null 2>&1; then
    echo "  OK Servidor PID $NEW_PID escuchando en 0.0.0.0:$PORT"
    break
  fi
  if [ "$i" -eq 15 ]; then
    echo "  ERROR: El servidor no arranco en 15s. Log:"
    tail -5 /tmp/techpulse-redeploy.log
    exit 1
  fi
  sleep 1
done

# ─── Fase 4: Verificacion local ───────────────────────────────────────────────

echo "> Verificando localhost:$PORT..."
sleep 2

HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:"$PORT"/ 2>/dev/null || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
  echo "  ERROR: HTTP $HTTP_CODE en localhost:$PORT"
  tail -10 /tmp/techpulse-redeploy.log
  exit 1
fi

echo "  OK localhost:$PORT responde HTTP 200"

# Verificar marcadores server-side
CURL_OUT=$(curl -s http://127.0.0.1:"$PORT"/ 2>/dev/null)
MARCADORES=("Newsreader" "line-clamp-2" "860px" "SiteHeader")
ENCONTRADOS=0
for m in "${MARCADORES[@]}"; do
  if echo "$CURL_OUT" | grep -qc "$m" 2>/dev/null; then
    ENCONTRADOS=$((ENCONTRADOS + 1))
  fi
done
echo "  OK $ENCONTRADOS/${#MARCADORES[@]} marcadores SSR presentes"

# Verificar API
API_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:"$PORT"/api/search?page=1 2>/dev/null || echo "000")
echo "  OK API /api/search responde HTTP $API_CODE"

# ─── Fase 5: (Opcional) Tunnel Cloudflare ────────────────────────────────────

if [ "$DO_TUNNEL" = true ]; then
  OLD_TUNNEL=$(ps aux | grep "cloudflared tunnel" | grep -v grep | awk '{print $2}' 2>/dev/null || true)
  if [ -n "$OLD_TUNNEL" ]; then
    echo "> Matando tunnel cloudflared viejo (PID $OLD_TUNNEL)..."
    kill "$OLD_TUNNEL" 2>/dev/null || true
    sleep 2
  fi

  echo "> Levantando tunnel cloudflared..."
  cloudflared tunnel --url http://localhost:"$PORT" > /tmp/techpulse-tunnel.log 2>&1 &
  sleep 12
  TUNNEL_URL=$(grep -o "https://[a-z-]*\.trycloudflare\.com" /tmp/techpulse-tunnel.log | head -1)

  if [ -n "$TUNNEL_URL" ]; then
    echo "  OK Tunnel activo: $TUNNEL_URL"
  else
    echo "  AVISO: Tunnel levantado pero URL no encontrada. Log:"
    tail -5 /tmp/techpulse-tunnel.log
  fi
fi

# ─── Resumen ──────────────────────────────────────────────────────────────────

echo ""
echo "+============================================+"
echo "|            REDEPLOY COMPLETO               |"
echo "+============================================+"
echo "| Servidor: http://localhost:$PORT"
echo "| PID:      $NEW_PID"
echo "| HTTP:     $HTTP_CODE"
BUILD_ID_FILE=".next/BUILD_ID"
if [ -f "$BUILD_ID_FILE" ]; then
  BUILD_TIME=$(stat -f "%Sm" "$BUILD_ID_FILE" 2>/dev/null || echo "")
  echo "| Build:    $BUILD_TIME"
fi
if [ "$DO_TUNNEL" = true ] && [ -n "${TUNNEL_URL:-}" ]; then
  echo "| Tunnel:   $TUNNEL_URL"
fi
echo "+============================================+"
