# Parkir Arjawinangun

Aplikasi manajemen parkir pintar **Arjawinangun** dengan tarif otomatis, pembayaran digital berbasis **QR Code (QRIS)**, laporan harian (CSV & cetak), notifikasi real-time saat kendaraan keluar, dan dashboard analitik performa.

Aplikasi ini sudah **siap diubah menjadi APK Android secara otomatis melalui GitHub Actions** dan mendukung mode **Standalone Offline** di HP Android (menggunakan penyimpanan lokal otomatis saat tanpa server).

## Aset Logo & Ikon Yang Sudah Disediakan
- `resources/icon.png` — Logo APK resolusi tinggi (1024×1024)
- `resources/icon-foreground.png` & `resources/icon-background.png` — Ikon adaptif Android (`#0A6440`)
- `resources/splash.png` — Splash screen hijau khas Parkir Arjawinangun
- `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`, `public/icon.svg`

## Cara Build APK Otomatis di GitHub

1. **Upload / Push seluruh folder project ini ke repository GitHub Anda** (pastikan folder `.github/workflows/build-apk.yml` ikut ter-upload!).
2. Buka tab **Actions** di repository GitHub Anda.
3. Workflow **`Build Android APK - Parkir Arjawinangun`** akan otomatis berjalan saat Anda push ke branch `main`/`master` (atau bisa dijalankan manual lewat tombol **Run workflow**).
4. Setelah selesai (tanda centang hijau), klik run workflow tersebut lalu download file **`Parkir-Arjawinangun-APK`** di bagian **Artifacts**.
5. Ekstrak file ZIP tersebut, lalu install **`Parkir-Arjawinangun.apk`** di HP Android Anda.

> **Tips Release:** Jika Anda membuat tag versi (contoh: `v1.0.0`), workflow akan otomatis membuat halaman **GitHub Releases** lengkap dengan file APK siap unduh.

## Perintah Pengembangan Lokal
- Menjalankan mode web + server real-time (WebSocket): `npm run dev`
- Build web + PWA: `npm run build`
- Sinkronisasi ke project Android Capacitor: `npm run cap:sync`
