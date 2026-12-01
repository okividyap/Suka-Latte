# CoffeeFlow POS — Panduan Koneksi TiDB Cloud Serverless

## 1. Buat Cluster Gratis di TiDB Cloud
1. Buka [tidbcloud.com](https://tidbcloud.com/) lalu buat cluster **TiDB Cloud Serverless**.
2. Klik **Connect** pada cluster Anda, buat password, lalu salin informasi berikut:
   - **Host** (contoh: `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`)
   - **Port**: `4000`
   - **User** (contoh: `3xxxx.root`)
   - **Password**

## 2. Jalankan Schema SQL di TiDB Cloud
1. Di Dashboard TiDB Cloud, buka **SQL Editor** (atau koneksi via MySQL CLI).
2. Copy-paste isi file `tidb/migrations/001_coffeeflow_tidb_schema.sql` dan klik **Run**.

## 3. Isi File `.env`
Salin `.env.example` menjadi `.env` di folder utama proyek (`qris-pos-system/.env`), lalu isi:

```env
TIDB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
TIDB_PORT=4000
TIDB_USER=your_tidb_user
TIDB_PASSWORD=your_tidb_password
TIDB_DATABASE=coffeeflow_pos
TIDB_SERVER_PORT=4100
TIDB_API_KEY=rahasia-kasir-123
```

## 4. Jalankan TiDB Cloud Sync Server
```bash
cd tidb-server
npm install
npm start
```

## 5. Hubungkan di Aplikasi CoffeeFlow POS
1. Login sebagai **Super Admin** (PIN `1234`) → buka menu **Toko & Cloud**.
2. Aktifkan **Sinkronisasi TiDB Cloud**, isi URL `http://localhost:4100` (atau IP lokal komputer kasir seperti `http://192.168.1.10:4100` untuk akses dari tablet/HP lain di Wi-Fi yang sama), isi API Key jika dipasang, lalu klik **Tes Koneksi**.
