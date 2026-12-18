# LaundryKu Mobile (Flutter & Dart)

Aplikasi mobile resmi untuk **LaundryKu** yang dibangun menggunakan **Dart** dan **Flutter**.

Aplikasi ini mengemas seluruh sistem, tampilan desain Stitch, logika pemesanan, pelacakan live kurir (Leaflet map), kuitansi PDF, serta portal staf (Admin, Kasir, Kurir) ke dalam platform mobile (Android & iOS) **tanpa mengubah tampilan dan sistem web aslinya**.

---

## 📱 Keunggulan Versi Mobile Flutter

1. **Tampilan & Sistem 100% Identik (Pixel-Perfect)**:
   - Desain responsif, font Plus Jakarta Sans & Inter, warna maroon premium LaundryKu (`#7A1326`), dan interaksi CSS/JS berjalan utuh.
   - State & penyimpanan data tersinkronisasi via `LaundryKu` LocalStorage di `laundryku-data.js`.
   - Peta interaktif Leaflet untuk pelacakan kurir live berjalan lancar.
   - Fitur cetak/unduh kuitansi PDF (`html2pdf.bundle.min.js`) tetap aktif.

2. **Server Lokal Tersemat (Dart LocalAssetServer)**:
   - Menggunakan server HTTP localhost internal (`127.0.0.1`) dari Dart `dart:io`.
   - Bebas kendala CORS atau pembatasan protokol `file://` di Android/iOS.
   - Mendukung routing internal antar halaman (`index.html`, `pesan.html`, `lacak.html`, `riwayat.html`, `login-staf.html`, dll.).

3. **Fitur Native Mobile**:
   - **PopScope Back Button**: Tombol kembali fisik Android menavigasi riwayat web sebelum konfirmasi keluar aplikasi.
   - **Pull to Refresh**: Tarik ke bawah untuk memuat ulang halaman.
   - **Bottom Navigation Bar**: Navigasi cepat antar Beranda, Pesan, Lacak, Riwayat, dan Staf.
   - **Menu Lompat Cepat (Portal Switcher)**: Akses instan ke 10+ modul (Beranda, Pesan, Lacak GPS, Admin, Kasir, Kurir, Bantuan).
   - **Mode Layar Penuh (Fullscreen Mode)**: Opsi melihat tampilan murni 100% tanpa AppBar/NavigationBar.
   - **Penanganan Link Eksternal**: Tautan telepon (`tel:`), email (`mailto:`), dan WhatsApp (`wa.me`) otomatis membuka aplikasi native pengguna via `url_launcher`.
   - **Model Data Dart**: Struktur data `LaundryOrder`, `LaundryService`, `LaundryVoucher`, dan `LaundryStaff` telah tersedia di folder `lib/models/`.

---

## 📂 Struktur Proyek Mobile

```
mobile/
├── android/                   # Konfigurasi native Android (Permissions, Cleartext, Theme)
├── ios/                       # Konfigurasi native iOS (AppTransportSecurity, Permissions)
├── assets/
│   └── web/                   # Bundel web assets LaundryKu (HTML, CSS, JS, Leaflet, SVG)
├── lib/
│   ├── main.dart              # Entrypoint Flutter, UI Shell, WebView Controller, Navigation
│   ├── services/
│   │   └── local_asset_server.dart # Server localhost tersemat dalam Dart
│   └── models/
│       ├── order_model.dart   # Model Dart untuk pesanan
│       ├── service_model.dart # Model Dart untuk layanan laundry
│       ├── voucher_model.dart # Model Dart untuk voucher promo
│       └── staff_model.dart   # Model Dart untuk data akun staf
├── test/
│   └── widget_test.dart       # Unit & widget smoke test
└── pubspec.yaml               # Dependensi (webview_flutter, url_launcher, assets)
```

---

## 🚀 Cara Menjalankan Aplikasi Mobile

### 1. Masuk ke direktori mobile
```powershell
cd mobile
```

### 2. Jalankan di HP Android / Emulator
Pastikan HP Android terhubung via USB Debugging atau emulator Android sedang berjalan:
```powershell
flutter run
```

### 3. Build APK Release untuk Android
Untuk menghasilkan file installer `.apk` yang siap diinstall ke smartphone Android:
```powershell
flutter build apk --release
```
File APK hasil build akan berada di:
`mobile/build/app/outputs/flutter-apk/app-release.apk`

### 4. Build App Bundle (AAB) untuk Google Play Store
```powershell
flutter build appbundle --release
```

---

## 🔒 Sistem Web Asli Tetap Aman
Seluruh file web di folder utama (`../index.html`, `../pesan.html`, `../admin.html`, dll.) **tidak mengalami perubahan sama sekali**. Anda tetap dapat membuka versi web di browser desktop atau mendeploynya ke Netlify / Vercel / GitHub Pages kapan saja.
