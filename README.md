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
   ```
   *(Tutup dan buka kembali terminal setelah instalasi selesai agar perintah `cloudflared` dikenali).*

---

### 2. Clone Repository & Instalasi Dependensi Web
Buka **PowerShell** atau **CMD** di folder tujuan, lalu jalankan:

```powershell
git clone [https://github.com/USERNAME/NAMA-REPO.git](https://github.com/USERNAME/NAMA-REPO.git)
cd NAMA-REPO
npm install
```

Jalankan server Next.js agar dapat menerima koneksi dari luar (`0.0.0.0`):

```powershell
npm run dev -- -H 0.0.0.0
```

---

### 3. Konfigurasi Windows Defender Firewall (Wajib)
Secara bawaan, **Windows Firewall** memblokir koneksi masuk ke port `3000` dari perangkat lain (seperti ESP32) dan memblokir komunikasi lokal jika profil Wi-Fi berstatus *Public*.

#### A. Ubah Profil Jaringan Wi-Fi/Hotspot ke Private
1. Buka **Settings** (`Win + I`) -> **Network & internet** -> **Wi-Fi**.
2. Klik nama jaringan Wi-Fi / Hotspot yang terhubung dengan ESP32.
3. Pada bagian **Network profile type**, pilih **Private network** (Jaringan Privat).

#### B. Buka Port `3000` di Windows Firewall
Pilih salah satu cara berikut:

* **Cara Cepat (PowerShell sebagai Administrator):**
  Klik kanan menu **Start** -> pilih **Terminal (Admin)** atau **PowerShell (Admin)**, lalu jalankan:
  ```powershell
  New-NetFirewallRule -DisplayName "Smart Poultry NextJS 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
  ```

* **Cara Manual (GUI):**
  1. Tekan `Win + R`, ketik `wf.msc`, lalu tekan **Enter**.
  2. Klik **Inbound Rules** di panel kiri -> klik **New Rule...** di panel kanan.
  3. Pilih **Port** -> klik **Next**.
  4. Pilih **TCP**, isi **Specific local ports** dengan `3000` -> klik **Next**.
  5. Pilih **Allow the connection** -> klik **Next**.
  6. Centang semua profil (**Domain**, **Private**, **Public**) -> klik **Next**.
  7. Beri nama `Smart Poultry NextJS 3000` -> klik **Finish**.

---

### 4. Menjalankan Cloudflare Tunnel (Akses Jarak Jauh / HTTPS)
Buka jendela **PowerShell / CMD baru** (biarkan terminal `npm run dev` tetap berjalan), lalu jalankan:

```powershell
cloudflared tunnel --url [http://127.0.0.1:3000](http://127.0.0.1:3000)
```

Salin URL publik yang muncul di terminal (contoh: `https://xxxx-xxxx.trycloudflare.com`).

---

### 5. Konfigurasi & Upload Kode ESP32
1. Buka file sketch `.ino` di **Arduino IDE**.
2. Sesuaikan konfigurasi Wi-Fi dan `SERVER_URL`:
   ```cpp
   const char* WIFI_SSID = "NAMA_WIFI_2.4GHZ";
   const char* WIFI_PASSWORD = "PASSWORD_WIFI";

   // Menggunakan Cloudflare Tunnel (wajib https:// dan diakhiri /api/sensor):
   const char* SERVER_URL = "[https://xxxx-xxxx.trycloudflare.com/api/sensor](https://xxxx-xxxx.trycloudflare.com/api/sensor)";

   // ATAU jika menggunakan IP Lokal LAN Windows (cek via perintah 'ipconfig'):
   // const char* SERVER_URL = "[http://192.168.1.10:3000/api/sensor](http://192.168.1.10:3000/api/sensor)";
   ```
   > **Penting:** Pastikan jaringan Wi-Fi/Hotspot berjalan di frekuensi **2.4 GHz** (chip ESP32 tidak mendukung Wi-Fi 5 GHz) dan tidak ada spasi di dalam tanda kutip `SERVER_URL`.
3. Pilih board **DOIT ESP32 DEVKIT V1** dan port COM yang sesuai, lalu klik **Upload**.
4. Buka **Serial Monitor** (baud rate `115200`) dan pastikan muncul pesan `HTTP POST Berhasil, Kode: 200`.

---

## Panduan Instalasi Singkat (Linux)

1. **Clone & instal dependensi:**
   ```bash
   git clone [https://github.com/USERNAME/NAMA-REPO.git](https://github.com/USERNAME/NAMA-REPO.git)
   cd NAMA-REPO
   npm install
   ```

2. **Buka port `3000` di firewall (pilih sesuai distro):**
   ```bash
   # Fedora / RHEL / Arch (firewalld)
   sudo firewall-cmd --add-port=3000/tcp --permanent && sudo firewall-cmd --reload

   # Ubuntu / Debian (ufw)
   sudo ufw allow 3000/tcp
   ```

3. **Jalankan server & Cloudflare Tunnel (di 2 tab terminal terpisah):**
   ```bash
   # Terminal 1
   npm run dev -- -H 0.0.0.0

   # Terminal 2
   cloudflared tunnel --url [http://127.0.0.1:3000](http://127.0.0.1:3000)
   ```

4. **Upload kode ke ESP32:**
   Pastikan port serial memiliki izin akses (`sudo usermod -aG uucp $USER` di Arch atau `sudo usermod -aG dialout $USER` di Ubuntu), sesuaikan `SERVER_URL` dengan akhiran `/api/sensor`, lalu upload via Arduino IDE.

---

## Troubleshooting Umum
- **Dasbor tetap bertuliskan `Waiting Node` padahal Serial Monitor `Kode: 200`:**
  Pastikan `SERVER_URL` di kode ESP32 diakhiri dengan **`/api/sensor`**, bukan hanya domain utamanya saja.
- **ESP32 gagal terhubung ke Wi-Fi (`Connecting.....` terus-menerus):**
  Pastikan hotspot HP atau router menggunakan pita **2.4 GHz**, bukan 5 GHz.
- **`HTTP POST Gagal: connection refused` pada mode LAN:**
  Periksa kembali aturan **Windows Firewall** port `3000` dan pastikan profil Wi-Fi sudah diubah menjadi **Private**.