# SIPADES v2.0
### Sistem Informasi Pertanahan Desa

Aplikasi web untuk manajemen data pajak bumi dan bangunan (PBB) tingkat desa. Digitasi bidang tanah langsung di atas citra satelit, manajemen NOP, dashboard statistik, dan ekspor ke GeoJSON/CSV.

---

## Fitur

- **Dashboard** — Statistik KPI, daftar bidang terbaru, distribusi kelas & status
- **Peta Satelit** — Citra Esri + Google Satellite, zoom hingga level 21
- **Digitasi Google Earth-style** — Klik titik → garis terbentuk otomatis → dblclick/Enter selesai
- **Edit Titik** — Drag vertex untuk ubah bentuk bidang
- **Area HUD** — Luas & keliling dihitung real-time saat menggambar
- **Data Pajak** — Tabel lengkap dengan filter & pencarian
- **Rekapitulasi** — Statistik, distribusi kelas, ringkasan per status, cetak
- **Export** GeoJSON (QGIS-compatible) + CSV (Excel-ready dengan BOM UTF-8)
- **Import** GeoJSON dari file sebelumnya
- **Persistent** — Data tersimpan di localStorage browser

---

## Struktur

```
sipades/
├── index.html
├── css/main.css
├── js/
│   ├── config.js      Pengaturan lokasi desa
│   ├── geometry.js    Kalkulasi luas & keliling geodetik
│   ├── parcels.js     CRUD data bidang + localStorage
│   ├── map.js         Leaflet engine + digitasi + edit vertex
│   ├── ui.js          Rendering semua halaman
│   ├── io.js          Export/import GeoJSON & CSV
│   └── app.js         Bootstrap + navigasi
└── assets/favicon.svg
```

---

## Menjalankan

```bash
# Python
python -m http.server 8080

# Node
npx serve .

# VS Code → Live Server extension → klik kanan index.html
```

## Deploy GitHub Pages

1. Push ke repository GitHub
2. Settings → Pages → Source: `main` → `/root`
3. Akses di `https://username.github.io/nama-repo`

---

## Shortcut Keyboard

| Tombol | Fungsi |
|--------|--------|
| `1` | Dashboard |
| `2` | Peta Bidang |
| `3` | Data Pajak |
| `4` | Rekapitulasi |
| `N` | Mode Navigasi (di peta) |
| `D` | Mode Gambar (di peta) |
| `E` | Mode Edit Titik (di peta) |
| `Z` | Undo titik terakhir (saat menggambar) |
| `Enter` | Selesai menggambar |
| `Esc` | Batal / keluar mode |

---

## Konfigurasi Lokasi

Klik ikon ⚙️ di sidebar → isi nama desa, koordinat, zoom awal.

Koordinat: buka Google Maps → klik kanan lokasi desa → salin angka.

---

MIT License
