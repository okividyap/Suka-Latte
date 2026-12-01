#!/bin/bash
cd "$(dirname "$0")"
echo "Menyiapkan CoffeeFlow POS..."
if [ ! -f "./dist/index.html" ]; then
  npm run build
fi
node ./scripts/live-preview.mjs
