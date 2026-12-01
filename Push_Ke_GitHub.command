#!/bin/bash
cd "$(dirname "$0")"
node ./scripts/auto-push.mjs
echo ""
read -p "Tekan Enter untuk menutup jendela ini..."
