#!/usr/bin/env bash
# Sends test enquiries to the lead-response workflow (workflows/lead-response).
# Usage:
#   scripts/send-test-enquiry.sh <your-email> [n8n-base-url] [test|prod]
# Examples:
#   scripts/send-test-enquiry.sh you@example.com                       # test URL on localhost:5678
#   scripts/send-test-enquiry.sh you@example.com http://localhost:5678 prod
set -euo pipefail
EMAIL="${1:?Give the email address that should receive the acknowledgement}"
BASE="${2:-http://localhost:5678}"
MODE="${3:-test}"
if [ "$MODE" = "prod" ]; then PATH_PART="webhook"; else PATH_PART="webhook-test"; fi
URL="$BASE/$PATH_PART/fettle-enquiry"

echo "1) Enquiry WITH email -> $URL"
curl -sS -X POST "$URL" -H 'Content-Type: application/json' \
  -d "{\"name\":\"Test Customer\",\"email\":\"$EMAIL\",\"phone\":\"07700 900123\",\"message\":\"TEST – quote for a new kitchen\"}"
echo
if [ "$MODE" = "test" ]; then
  echo "In test mode n8n listens for one event at a time."
  read -r -p "Click 'Execute workflow' in n8n again, then press Enter to send the second test... "
fi
echo "2) Enquiry WITHOUT email -> $URL"
curl -sS -X POST "$URL" -H 'Content-Type: application/json' \
  -d '{"name":"No Email Test","phone":"07700 900456","message":"TEST – please call me"}'
echo
