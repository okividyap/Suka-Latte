# CoffeeFlow POS — QR Menu Self-Ordering & POS Terintegrasi

Sistem terintegrasi untuk coffee shop berdasarkan spesifikasi **PRD.md v1.0 (1 Desember 2026)**.

---

## ☕ Ringkasan Spesifikasi (PRD v1.0)

- **Nama Proyek:** CoffeeFlow POS
- **Bahasa Aplikasi:** Bahasa Indonesia
- **Zona Waktu:** `Asia/Makassar` (WITA)
- **Jenis Bisnis:** Coffee Shop
- **Metode Pembayaran Awal:** **Cash di kasir** (Penghitungan uang diterima & kembalian di server; no QRIS/e-wallet pada v1)
- **Koneksi Printer:** Abstraksi `PrinterAdapter` mendukung **LAN/Ethernet** dan **Wi-Fi** (ESC/POS 80mm)
- **Cakupan:** Full System — QR Menu, POS Staf, Printer Bar & Kitchen, Laporan Finansial, dan Inventori Dasar

---

## 🚀 Cara Menjalankan Aplikasi

1. Buka folder proyek di Terminal:
   ```bash
   cd /Users/oki.vidyapgmail.com/Documents/qris-pos-system
   npm run dev
   ```
2. Buka di browser: **[http://localhost:3001/](http://localhost:3001/)**

---

## 📋 Alur Operasional End-to-End (Sesuai PRD)

### 1. Customer (Scan QR Meja)
* Buka: `http://localhost:3001/customer/T05`
* Customer memindai QR meja (misal Meja T05), memilih produk (Coffee, Non-Coffee, Tea, Food, Snack, Dessert), memilih modifier (Ukuran, Hot/Iced, Sugar Level, Ice Level, Extra Shot, Topping), dan memasukkan catatan.
* Keranjang menampilkan estimasi harga. Customer menekan **"Kirim Pesanan ke Staf (Tanpa Bayar)"**.
* Status pesanan menjadi `WAITING_CONFIRMATION` (Menunggu Repeat Order).
* Customer dapat menekan tombol **"Panggil Staf"** jika membutuhkan bantuan.

### 2. Service Staff (Repeat Order & Konfirmasi)
* Buka: `http://localhost:3001/pos`
* Bel notifikasi berbunyi saat order baru masuk.
* Staf membuka kartu pesanan dan mendatangi meja customer untuk membacakan ulang seluruh isi order (*repeat order checklist*).
* Jika ada perubahan, staf dapat langsung mengedit item.
* Setelah customer menyatakan cocok, staf menekan **"Konfirmasi — Sudah Benar & Kirim ke Stasiun"**.
* Server mengunci pesanan (*optimistic concurrency version check*), membuat tiket produksi, dan memotong reservasi bahan baku.

### 3. Stasiun Bar & Kitchen (Produksi Terpisah)
* **Bar KDS**: `http://localhost:3001/bar` (Hanya menerima pesanan minuman: Espresso, Latte, Kopi Susu, Matcha, Tea).
* **Kitchen KDS**: `http://localhost:3001/kitchen` (Hanya menerima pesanan makanan & snack: Nasi Goreng, Club Sandwich, French Fries, Croissant).
* Staf produksi dapat memperbarui status item: `QUEUED` $\rightarrow$ `PREPARING` $\rightarrow$ `READY`.
* Tersedia tombol cetak ulang dengan label khusus **`[REPRINT]`**.

### 4. Kasir & Pembayaran Cash (Selesai Makan)
* Customer mendatangi kasir saat selesai makan.
* Kasir membuka pesanan meja $\rightarrow$ Klik **"Bayar Cash"**.
* Kasir memasukkan nominal uang tunai yang diterima $\rightarrow$ Sistem menghitung uang kembalian.
* Kasir menekan **"Selesaikan Pembayaran Cash & Cetak Struk"**.
* Transaksi tercatat lunas (`PAID`), order ditutup (`COMPLETED`), uang masuk ke kas shift kasir (*Cash Shift Drawer*), dan meja kembali kosong (`AVAILABLE`).

---

## 📦 Modul Tambahan

- **Inventori & BOM Resep (`/inventory`)**: Pengurangan stok otomatis berdasarkan resep saat pesanan dikonfirmasi, peringatan stok minimum (*Low Stock Alert*), dan penyesuaian stok manual (*Stock Opname*).
- **Laporan & Shift Kasir (`/reports`)**: Total penjualan kotor, total transaksi, rata-rata transaksi (AOV), rekonsiliasi kas laci kasir (*Expected Cash vs Actual Cash*), produk terlaris, dan ekspor data ke file CSV.
- **Audit Trail Log (`/audit`)**: Pencatatan kronologis 100% perubahan penting (repeat order, konfirmasi, pembatalan, pembayaran, pergerakan stok).
- **Local Print Gateway (`/gateway`)**: Pengaturan printer LAN/Wi-Fi 80mm ESC/POS dan buku catatan antrean cetak (*outbox ledger*).
