#!/usr/bin/env bash
# OmlyDesk connection-server helper.
# Usage: ./omlydesk.sh {up|down|restart|logs|key|status}
set -euo pipefail

cd "$(dirname "$0")"

# Pick "docker compose" (v2) or "docker-compose" (v1), whichever exists.
if docker compose version >/dev/null 2>&1; then
  DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  DC="docker-compose"
else
  echo "ERROR: Docker Compose not found. Install Docker first (see DEPLOY.md)." >&2
  exit 1
fi

KEY_FILE="./data/id_ed25519.pub"

require_env() {
  if [ ! -f .env ]; then
    echo "ERROR: no .env file. Run: cp .env.example .env  and edit it." >&2
    exit 1
  fi
}

show_key() {
  if [ -f "$KEY_FILE" ]; then
    echo "OmlyDesk public key (clients paste this as 'Key'):"
    echo
    cat "$KEY_FILE"
    echo
  else
    echo "Public key not generated yet. Start the server once:  ./omlydesk.sh up"
    echo "Then wait a few seconds and run:  ./omlydesk.sh key"
    echo "(Fallback — read it from the logs:)"
    $DC logs hbbs 2>/dev/null | grep -i "Key:" || true
  fi
}

case "${1:-}" in
  up)
    require_env
    $DC pull
    $DC up -d
    echo "Started. Waiting for key generation..."
    sleep 3
    show_key
    ;;
  down)    $DC down ;;
  restart) $DC restart ;;
  logs)    $DC logs -f --tail=100 ;;
  status)  $DC ps ;;
  key)     show_key ;;
  *)
    echo "Usage: $0 {up|down|restart|logs|key|status}"
    exit 1
    ;;
esac
