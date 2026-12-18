# LaundryKu – Website & Mobile App

## 🌐 Website
Buka `index.html` di browser (perlu internet untuk Tailwind CDN & font). Atau deploy folder ini ke hosting statis (Netlify, Vercel, GitHub Pages).

Halaman pelanggan: index, pesan, sukses, lacak, lacak-gps, riwayat, bantuan
Halaman staf: login-staf -> admin / admin-pesanan / admin-layanan / admin-staf, kasir / kasir-bayar, kurir
Akun demo login: admin@laundryku.co.id / admin123, kasir1@laundryku.co.id / kasir123, kurir.rian@laundryku.co.id / kurir123

---

## 📱 Aplikasi Mobile (Flutter & Dart)
Aplikasi mobile telah dibuat di folder `mobile/` menggunakan **Dart & Flutter**:
- Tampilan dan sistem web 100% terjaga tanpa perubahan pada file website utama.
- Menjalankan sistem web secara seamless melalui server lokal tersemat (`LocalAssetServer`) dan WebView modern.
- Dilengkapi integrasi native mobile (Back Button handling, Pull-to-Refresh, Bottom Navigation Bar, Portal Switcher, dan Fullscreen mode).
- Untuk menjalankan:
  ```powershell
  cd mobile
  flutter run
  ```
- Untuk build file APK Android:
  ```powershell
  cd mobile
  flutter build apk --release
  ```
  Panduan lengkap mobile ada di [`mobile/README.md`](mobile/README.md).

"# Laundryku" 
