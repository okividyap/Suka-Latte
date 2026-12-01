# CoffeeFlow Local Print Gateway (Bridge Printer Fisik LAN & Wi-Fi)

Bridge Node.js ringan (tanpa dependensi eksternal) untuk mengirim tiket Bar, Kitchen, Struk Kasir, dan Z-Report secara otomatis ke **Printer Thermal 80mm LAN/Ethernet atau Wi-Fi (Port 9100)**.

## Cara Menjalankan di Komputer Kasir / Mini PC
1. Pastikan komputer kasir terhubung ke router Wi-Fi / LAN yang sama dengan printer thermal.
2. Jalankan perintah berikut di Terminal:
   ```bash
   cd print-gateway
   node server.js
   ```
3. Gateway aktif di `http://localhost:4000`.
4. Di aplikasi CoffeeFlow POS, buka menu **Print Gateway** $\rightarrow$ isi IP statis printer Bar, Kitchen, dan Kasir $\rightarrow$ klik **Cek Status Gateway** & **Tes Cetak Fisik**.
