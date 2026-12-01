#!/bin/bash
cd "$(dirname "$0")/tidb-server"
echo "Menyiapkan TiDB Cloud Sync Server (Port 4100)..."
if [ ! -d "./node_modules/mysql2" ]; then
  npm install
fi
node server.js
