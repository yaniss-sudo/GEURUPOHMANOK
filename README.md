# Smart Poultry Dashboard (IoT Monitoring & Environmental Control)

Sistem monitoring dan kontrol otomatis suhu serta kelembapan kandang ayam broiler fase *brooding* (umur 1–7 hari) berbasis **ESP32** dan **Next.js**. Mendukung akses lokal (LAN) maupun jarak jauh menggunakan **Cloudflare Tunnel (HTTPS)**.

## Fitur Utama
- **Real-Time Monitoring:** Pembaruan data suhu (°C), kelembapan (% RH), status kipas, dan status sistem setiap 2 detik.
- **Kontrol Histeresis Otomatis & Manual:** Kipas menyala otomatis saat suhu $\ge 31.0^\circ\text{C}$ atau kelembapan $\ge 75\%$, dan mati saat suhu $\le 30.0^\circ\text{C}$ serta kelembapan $\le 70\%$. Mendukung kontrol manual (*Force ON / Force OFF*) dan perubahan batas suhu langsung dari dasbor.
- **Grafik & Riwayat Data:** Grafik garis ganda (*dual-axis*) interaktif (10, 20, 40, 60 titik data) dan tabel log 60 pembacaan terakhir.
- **Notifikasi Peringatan (*Recent Alerts*):** Mencatat otomatis kejadian suhu tinggi, kipas menyala, dan suhu kembali normal.

---

## Skema Pin Hardware (ESP32)

| Komponen | Pin ESP32 | Keterangan |
| :--- | :--- | :--- |
| **Sensor DHT11 (Data)** | `GPIO 15` | Pembacaan suhu & kelembapan |
| **Relay Kipas (IN)** | `GPIO 21` | Aktif `LOW` (`RELAY_ON = LOW`) |
| **LED Indikator** | `GPIO 18` | Aktif `HIGH` saat kipas menyala |
| **VCC & GND** | `3V3 / VIN` & `GND` | Sesuaikan dengan tegangan modul relay (3.3V / 5V) |

---

## Panduan Instalasi & Konfigurasi (Khusus Windows)

### 1. Prasyarat Software
Pastikan aplikasi berikut sudah terinstal di Windows:
1. **Node.js (Versi LTS):** Unduh dan instal dari [nodejs.org](https://nodejs.org/).
2. **Git for Windows:** Unduh dan instal dari [git-scm.com](https://git-scm.com/).
3. **Arduino IDE 2.x:** Unduh dari [arduino.cc](https://www.arduino.cc/en/software), lalu instal:
   - Board package **esp32** by Espressif Systems (via *Boards Manager*).
   - Library **DHT sensor library** by Adafruit & **Adafruit Unified Sensor** (via *Library Manager*).
4. **Cloudflared (untuk akses publik HTTPS):**
   Buka **Command Prompt (CMD)** atau **PowerShell**, lalu jalankan:
   ```powershell
   winget install --id Cloudflare.cloudflared