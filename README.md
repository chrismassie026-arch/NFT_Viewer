# Sepolia dNFT Viewer

Aplikasi web ringan untuk menampilkan, memfilter, dan melakukan *live sync* koleksi NFT (termasuk Dynamic NFT / dNFT) pada jaringan **Ethereum Sepolia Testnet**. Dibangun menggunakan vanilla HTML, CSS, dan JavaScript — tanpa framework, tanpa build tool.

---

## Fitur

- **Koneksi MetaMask** — Hubungkan wallet langsung dari browser untuk auto-fill alamat.
- **Load NFT via Alchemy API** — Mengambil semua NFT beserta metadata dari wallet manapun di Sepolia.
- **Deteksi dNFT otomatis** — NFT yang bersifat dinamis (termasuk kartu pemain MPL) ditandai dengan badge `dNFT`.
- **Filter & Pencarian** — Saring berdasarkan tipe (Semua / dNFT Only / Ada Gambar) atau cari berdasarkan nama dan koleksi.
- **Modal Detail** — Tampilkan gambar, atribut/trait, metadata kontrak, dan riwayat transfer.
- **Force Live Sync (On-Chain)** — Baca `tokenURI` langsung dari smart contract untuk mendapatkan data NFT yang paling mutakhir, melewati cache Alchemy.
- **Sync All dNFT** — Sinkronisasi massal semua dNFT dalam satu kali klik.
- **Konfigurasi API Key** — API Key Alchemy dapat diubah langsung dari UI dan tersimpan di `localStorage`.

---

## Struktur Proyek

```
📁 project/
├── index.html    # Markup HTML (struktur halaman & modal)
├── style.css     # Seluruh styling, CSS variables, animasi
├── app.js        # Seluruh logika aplikasi (fetch, render, filter, sync)
└── README.md     # Dokumentasi ini
```

---

## Cara Menjalankan

Karena aplikasi membuat request ke API eksternal (Alchemy), file harus diakses melalui HTTP server — bukan dibuka langsung sebagai `file://`.

### Menggunakan `npx serve` (direkomendasikan)

Pastikan [Node.js](https://nodejs.org) sudah terinstall, lalu jalankan di direktori proyek:

```bash
npx serve .
```

Buka browser dan akses:

```
http://localhost:3000
```

### Alternatif lain

```bash
# Python 3
python -m http.server 8080

# VS Code
# Install ekstensi "Live Server", klik kanan index.html > Open with Live Server
```

---

## Konfigurasi API Key

Aplikasi ini menggunakan **Alchemy NFT API v3** untuk jaringan Sepolia.

1. Daftar di [https://www.alchemy.com](https://www.alchemy.com) dan buat app baru dengan network **Ethereum Sepolia**.
2. Salin API Key dari dashboard.
3. Tempelkan key tersebut pada field **Konfigurasi API** di halaman aplikasi, lalu klik **Simpan Key**.

> Key disimpan di `localStorage` browser dan tidak dikirim ke server manapun selain Alchemy.

Nilai default adalah `demo` (key publik Alchemy dengan rate limit sangat ketat, hanya untuk uji coba awal).

---

## Cara Penggunaan

### 1. Hubungkan MetaMask (opsional)
Klik tombol **Connect MetaMask** di pojok kanan atas. Alamat wallet akan otomatis terisi dan NFT langsung dimuat.

### 2. Load NFT secara manual
Tempelkan alamat wallet (`0x...`) pada field input, lalu klik **⟳ Load NFTs**.

### 3. Lihat Detail NFT
Klik kartu NFT mana saja untuk membuka modal detail yang berisi gambar, trait, metadata kontrak, dan riwayat transfer.

### 4. Force Live Sync (On-Chain)
Di dalam modal detail, klik **⚡ Force Live Sync (On-Chain)** untuk membaca data langsung dari smart contract — berguna untuk dNFT yang atributnya sering berubah (seperti kartu pemain MPL).

### 5. Sync All dNFT
Klik tombol **⚡ Sync All** di header untuk mensinkronisasi semua dNFT dalam wallet sekaligus.

---

## Deteksi Dynamic NFT (dNFT)

Sebuah NFT dikategorikan sebagai **dNFT** apabila memenuhi salah satu kondisi berikut:

| Kondisi | Keterangan |
|---|---|
| `metadata.dynamic === true` | Field eksplisit di metadata |
| `metadata.dna` ada | Ciri khas generative NFT |
| `tokenUri` mengandung kata `dynamic` | Deteksi berbasis URI |
| Attribute `trait_type` = `games`, `state`, atau `player` | Ciri khas kartu MPL Indonesia |
| Nama kontrak mengandung `MPL` | Deteksi berbasis nama koleksi |

---

## Dependensi Eksternal

| Library | Versi | Fungsi |
|---|---|---|
| [ethers.js](https://docs.ethers.org/v5/) | 5.7.2 | Koneksi RPC & baca on-chain data |
| [Alchemy NFT API v3](https://docs.alchemy.com/reference/nft-api-quickstart) | v3 | Fetch NFT metadata & riwayat transfer |
| [Google Fonts](https://fonts.google.com) | — | Plus Jakarta Sans & Space Mono |

Tidak ada `npm install` atau build step yang diperlukan — semua library dimuat via CDN.

---

## Konteks Pengembangan

Proyek ini dibuat sebagai bagian dari penelitian skripsi berjudul:

> **"Implementasi Dynamic NFT (dNFT) untuk Kartu Pemain Esports MPL Indonesia Menggunakan Ethereum, Chainlink, dan FastAPI"**

Viewer ini digunakan untuk memverifikasi hasil deployment smart contract `MplPlayerCard_Optimized` (Model B — Layered) dan `PlayerCard_NonLayered` (Model A — Non-Layered) pada **Ethereum Sepolia Testnet**.

Alamat kontrak yang relevan:

| Model | Alamat Kontrak |
|---|---|
| Layered (Model B) | `0x53D6154E0f0320BC17F7cC118D7d83bc1a7625f8` |
| Non-Layered (Model A) | `0x8810065BdbD0cb8fa32E85162C8CC48F86A3157a` |

---

## Lisensi

Proyek ini dikembangkan untuk keperluan akademis. Bebas digunakan dan dimodifikasi.
