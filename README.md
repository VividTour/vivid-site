# Vivid — vivid.my.id

Website Vivid: Vite + Three.js + GSAP + Lenis, di-host di Cloudflare Workers (static assets).

## Struktur

```
index.html            Beranda (scroll: galaksi → jaringan AI → bola 360° → rumah)
ai/index.html         AI Solutions (klien, Bahasa Indonesia) + scene jaringan 3D
visual/index.html     360° & Konten, paket harga, ruangan 3D "Kosong ↔ AI Furniture"
website/index.html    Pemandu: landing page (paket visual) vs website perusahaan (AI)
portofolio/index.html Daftar proyek dengan filter
kontak/index.html     Formulir → membuka WhatsApp dengan pesan siap kirim
en/index.html         Portfolio English untuk perekrut (AI Solutions Engineer)
404.html
src/main.js           Smooth scroll, animasi, kursor, formulir, pemuat scene
src/styles.css        Semua styling
src/scenes/*.js       Scene Three.js (morph, network, room, field)
src/partials/*.html   Navigasi, footer, <head> bersama (disisipkan saat build)
public/               Disalin apa adanya: klien/*, _headers
```

## Perintah

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil di dist/
npm run preview    # cek hasil build
```

## Deploy ke Cloudflare (pertama kali)

1. **Pindahkan DNS vivid.my.id ke Cloudflare.** Di dash.cloudflare.com → Add a domain → `vivid.my.id` → paket Free.
   Cloudflare memberi 2 nameserver; ganti nameserver di panel registrar domain .my.id Anda ke dua nameserver itu.
   Tunggu sampai status domain "Active" (biasanya < 1 jam, maksimal 24 jam).
2. **Login wrangler:** `npx wrangler login`
3. **Deploy:** `npm run deploy`
   `wrangler.jsonc` sudah mengarahkan `vivid.my.id` dan `www.vivid.my.id` sebagai custom domain, jadi DNS dan SSL dibuat otomatis.
4. **Email:** di Cloudflare → Email → Email Routing, buat `hello@vivid.my.id` dan teruskan ke email pribadi Anda.

Update berikutnya cukup `npm run deploy`. Opsi lain: hubungkan repo GitHub di Workers & Pages → Create → Import repository,
build command `npm run build`, deploy command `npx wrangler deploy`, sehingga setiap push otomatis terbit.

## Subdomain klien

Halaman klien ada di `public/klien/<nama>/index.html` → `vivid.my.id/klien/<nama>/`.
Untuk subdomain seperti `pals.vivid.my.id`, buat Worker terpisah per klien (folder sendiri dengan `wrangler.jsonc`
berisi `routes: [{ "pattern": "pals.vivid.my.id", "custom_domain": true }]`).

## Yang perlu diisi sebelum launch

- [ ] `en/index.html`: ganti `https://www.linkedin.com/in/GANTI-USERNAME` dengan URL LinkedIn Anda
- [ ] Aktifkan Email Routing untuk `hello@vivid.my.id` (atau ganti alamatnya di `src/partials/*.html`, `kontak/`, `en/`)
- [ ] `public/klien/pancoran-waterpark/index.html`: nomor WhatsApp masih contoh (`6281234567890`)
- [ ] Gambar OG (1200×630) untuk tampilan saat link dibagikan: simpan di `public/og.jpg`, lalu tambahkan
      `<meta property="og:image" content="https://vivid.my.id/og.jpg">` di `src/partials/head.html`
- [ ] Nomor WhatsApp ada di `src/main.js` (`WA_NUMBER`) dan di partial/halaman (`wa.me/6285334260914`)
