# Teknik Rapor: Voice Widget SaaS

> **Tarih:** 6 Mayıs 2026
> **Proje:** voice-widget-saas
> **Dal:** main

---

## 1. Proje Genel Bakış

Bu proje, web sitelerine gömülebilen **yapay zeka destekli sesli asistan widget'ı** sunan bir SaaS platformudur. Müşteriler widget'ı kendi sitelerine küçük bir JavaScript snippet'ı ile ekler; son kullanıcılar ise tarayıcıdan mikrofonlarını kullanarak GPT tabanlı bir sesli asistanla gerçek zamanlı konuşabilir.

**Temel değer önerileri:**
- Tek satır embed kodu ile herhangi bir siteye entegre edilebilen sesli AI asistan
- Yönetici panelinden müşteri/widget yönetimi
- Demo link sistemi ile potansiyel müşterilere kişiselleştirilmiş demo sunma
- Tüm konuşmaların kaydedilmesi, transkript ve AI özet üretimi

---

## 2. Mimari & Teknoloji Stack

### Framework & Runtime
| Katman | Teknoloji | Versiyon |
|--------|-----------|----------|
| Frontend Framework | Next.js (App Router) | 16.0.7 |
| UI Kütüphanesi | React | 19.2.0 |
| Dil | TypeScript | ~5.x |
| Stil | Tailwind CSS | v4 |

### Backend & Veri
| Katman | Teknoloji | Versiyon |
|--------|-----------|----------|
| Veritabanı & Storage | Supabase (PostgreSQL + Object Storage) | 2.86.2 |
| AI / Sesli Model | OpenAI Realtime API (gpt-realtime-mini-2025-12-15) | @openai/agents-realtime 0.3.4 |
| Transkript Özeti | OpenAI GPT-4o-mini | — |

### Diğer Kütüphaneler
| Paket | Amaç |
|-------|-------|
| recharts | Admin paneli grafikleri |
| uuid | Benzersiz ID üretimi |
| xlsx | Veri dışa aktarımı |
| @radix-ui/react-slot | UI bileşen primitifi |

### Ses / WebRTC
- Tarayıcı WebRTC API'si (RTCPeerConnection + DataChannel)
- STUN sunucuları: `stun.l.google.com:19302`
- WebM formatında ses kaydı
- Web Audio API ile RMS analizi (görsel animasyon)

---

## 3. Klasör & Dosya Yapısı

```
voice-widget-saas/
├── app/
│   ├── admin/                  # Yönetici paneli (CRUD, çağrı geçmişi, demo yönetimi)
│   │   ├── page.tsx            # Ana dashboard – müşteri/widget yönetimi
│   │   ├── login/page.tsx      # Admin giriş sayfası
│   │   ├── calls/page.tsx      # Çağrı geçmişi & transkriptler
│   │   ├── demos/
│   │   │   ├── page.tsx        # Demo listesi
│   │   │   └── new/page.tsx    # Yeni demo oluşturma formu
│   │   └── usage/page.tsx      # Kullanım istatistikleri
│   ├── customer/               # Müşteri portalı (eksik/yarım)
│   │   ├── login/page.tsx
│   │   ├── dashboard/page.tsx
│   │   └── analytics/page.tsx
│   ├── demo/[token]/           # Dinamik demo sayfaları
│   │   ├── page.tsx            # Server component – token doğrulama
│   │   └── DemoClient.tsx      # Client component – widget render
│   ├── widget/page.tsx         # iframe hedefi olan widget sayfası
│   ├── api/
│   │   ├── realtime/route.ts   # OpenAI Realtime API proxy (Edge runtime)
│   │   ├── validate/route.ts   # API key doğrulama & widget config
│   │   ├── admin/              # Admin CRUD endpoint'leri
│   │   │   ├── login/          # Admin oturumu
│   │   │   ├── customers/      # Müşteri CRUD
│   │   │   ├── calls/          # Çağrı geçmişi
│   │   │   ├── demos/          # Demo listeleme/silme
│   │   │   ├── create-demo/    # Demo oluşturma
│   │   │   └── verify-demo/    # Demo doğrulama
│   │   ├── auth/customer/      # Müşteri oturum yönetimi
│   │   ├── customers/          # Müşteri ayarları & icon yükleme
│   │   └── usage/              # Ses yükleme & oturum raporu
│   ├── page.tsx                # Ana sayfa (placeholder)
│   ├── layout.tsx              # Root layout
│   └── globals.css             # Global stiller
│
├── components/
│   ├── VoicePopup.tsx          # Ana sesli widget bileşeni (~1000 satır)
│   └── ui/
│       ├── button.tsx
│       └── badge.tsx
│
├── lib/
│   ├── supabase.ts             # Supabase client
│   ├── auth-customer.ts        # Müşteri oturum helper'ı
│   └── utils.ts                # cn() class merge yardımcısı
│
├── public/
│   └── embed.js                # Sitelere gömülen JS snippet'ı
│
├── middleware.ts               # /admin/* route koruması
├── migration.sql               # DB şema v1
├── migration_v2.sql            # DB şema v2 (demo tracking)
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 4. Temel Özellikler

### 4.1 Widget Sistemi
- **embed.js** – Tek satırlık `<script>` etiketiyle siteye eklenir; API key URL parametresinden alınır.
- **iframe tabanlı izolasyon** – Widget `/widget?key=KEY` adresini iframe içinde yükler; tarayıcı izinleri (mikrofon) iframe'e verilir.
- **Boyutlandırma** – Kapalı: 56×56 px, Açık: 500 px (masaüstü) / %90 ekran (mobil). `postMessage` ile ebeveyn pencereye boyut bildirimi yapılır.

### 4.2 Sesli AI Konuşma (VoicePopup.tsx)
- OpenAI Realtime API ile **WebRTC** üzerinden çift yönlü ses akışı
- **Server-side VAD** (Voice Activity Detection) – konuşma başlayınca AI kesilir
- **Whisper** ile gerçek zamanlı transkripsiyon
- Özel **selamlama prompt'u** ve çok dilli dil algılama politikası
- 7 saniyelik sessizlik sonrası otomatik AI yanıtı
- 10 dakika maksimum oturum süresi
- Konuşma sırasında RMS tabanlı animasyonlu görsel geri bildirim

### 4.3 Kayıt & Analitik
- Her oturum WebM formatında kaydedilir → Supabase Storage'a yüklenir
- Tam transkript JSON olarak `usage_logs` tablosuna yazılır
- GPT-4o-mini ile otomatik AI özet üretimi
- Token sayımı (input/output) loglanır

### 4.4 Demo Sistemi
- Yönetici panelinden **lead bazlı demo linkleri** oluşturulur
- Demo sayfası: müşteri sitesinin ekran görüntüsü arka plan, üstünde VoicePopup
- Demo oturumları hangi URL'den, hangi lead'den geldiği takip edilir
- Harici bir "Demo Builder" servisi ile entegrasyon

### 4.5 Yönetici Paneli
- Müşteri oluşturma/düzenleme/silme (sistem promptu, renk, ses, model seçimi)
- API key otomatik üretimi (`pk_live_<UUID>`)
- Çağrı geçmişi: transkript, ses oynatma, AI özet, demo URL
- Demo linkleri yönetimi

### 4.6 Müşteri Ayarları
- Kendi OpenAI API key'ini kullanabilme
- Widget başlığı, birincil renk, tema (açık/koyu), ses seçimi
- Özel icon yükleme (Supabase Storage)

---

## 5. Veri Akışı

### 5.1 Widget Embed Akışı
```
Ziyaretçi sitesi
  → <script src="embed.js?key=pk_live_xxx"> yüklenir
  → embed.js bir <iframe src="/widget?key=pk_live_xxx"> oluşturur
  → /widget sayfası yüklenir
  → GET /api/validate?key=pk_live_xxx → Supabase customers tablosu sorgulanır
  → Widget konfigürasyonu (renk, ses, prompt...) döner
  → VoicePopup render edilir
```

### 5.2 Sesli Konuşma Akışı
```
Kullanıcı mikrofon butonuna basar
  → Tarayıcı getUserMedia() ile mikrofon alır
  → POST /api/realtime (SDP offer gönderilir)
     → API key veya demo token Supabase'de doğrulanır
     → usage_logs kaydı oluşturulur
     → SDP offer OpenAI Realtime API'ye iletilir
     → SDP answer + X-Session-Id döner
  → RTCPeerConnection kurulur (WebRTC P2P ~ OpenAI sunucuları)
  → Çift yönlü ses akışı başlar (kullanıcı ↔ GPT)
  → DataChannel üzerinden transkript olayları gelir
```

### 5.3 Oturum Kapatma Akışı
```
Kullanıcı kapatır / 10 dk dolar
  → Ses kaydı blob'u oluşturulur
  → POST /api/usage/upload → Supabase Storage → ses URL döner
  → POST /api/usage/report (transkript + istatistikler)
     → GPT-4o-mini ile özet üretilir
     → usage_logs güncellenir (transkript, audio_url, summary, token sayısı)
  → RTCPeerConnection kapatılır
```

### 5.4 Demo Oluşturma Akışı
```
Admin yeni demo formu doldurur (lead, URL, renk)
  → POST /api/admin/create-demo
     → Harici Demo Builder API'si çağrılır
     → demo_sessions tablosuna kaydedilir
  → Demo token ile /demo/[token] URL'i oluşturulur
  → Lead'e gönderilir
  → Lead sayfayı açar → demo_sessions'dan config okunur → VoicePopup yüklenir
```

---

## 6. Eksik veya Yarım Kalan Kısımlar

| Alan | Durum | Detay |
|------|-------|-------|
| Müşteri Portalı | Eksik | `app/customer/dashboard` ve `analytics` sayfaları iskelet halinde |
| Ödeme / Faturalandırma | Yok | `plan` alanı tabloda var ama hiç kullanılmıyor |
| Kullanım İstatistikleri (`/admin/usage`) | Muhtemelen stub | Referans var, içerik belirsiz |
| E-posta Bildirimleri | Yok | Kayıt/onboarding e-postası yok |
| Gelişmiş Analitik | Kısmi | recharts ve xlsx bağımlılığı var ama tam grafik implementasyonu belirsiz |
| Demo Builder Servisi | Harici bağımlılık | `DEMO_BUILDER_BASE_URL=http://localhost:3001` — production'da ne olacağı belirsiz |
| Şema Migration Yönetimi | Manuel SQL | Prisma veya resmi migration aracı yok |
| Rate Limiting | Yok | Hiçbir API endpoint'inde yok |
| Müşteri Şifre Hash | Eksik | Plaintext saklama var, bcrypt/Argon2 implementasyonu yapılmamış |

---

## 7. Potansiyel Sorunlar

### Kritik Güvenlik Açıkları

**a) Şifre Güvenliği**
- Admin şifresi `.env` dosyasında düz metin (`admin123`)
- Müşteri şifreleri Supabase'de **hash'lenmeden** saklanıyor
- **Risk:** Veritabanı sızıntısında tüm müşteri şifreleri açık

**b) Oturum Yönetimi**
- Cookie'lerde ham müşteri ID'si saklanıyor (JWT veya signed session yok)
- Sunucu tarafında session geçerliliği her istekte Supabase'e sorgu atarak doğrulanıyor — ölçeklenme sorunu

**c) CORS**
- Realtime API proxy muhtemelen `*` origin kabul ediyor — widget embed için gerekli ama aşırı geniş

**d) API Key'lerin Güvenliği**
- `pk_live_` prefix'li API key'ler URL parametresi olarak taşınıyor → sunucu loglarına düşebilir

**e) Supabase Anon Key**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` client-side'da açık — RLS (Row Level Security) politikaları doğru yapılandırılmazsa veri sızıntısı

### Teknik Borç

**f) Büyük Monolitik Bileşen**
- `VoicePopup.tsx` ~1000 satır, tek dosyada çok fazla sorumluluk: WebRTC yönetimi, ses kaydı, UI, oturum loglama — bakımı zorlaşıyor

**g) Hata Yönetimi**
- WebRTC bağlantı hataları bazı durumlarda sessizce yutulabilir
- Ağ kesintisinde oturum verisinin kayıp riski

**h) Demo Builder Harici Bağımlılığı**
- `localhost:3001` development ortamı değeri production'a taşınmamış
- Servis çevrimdışıysa demo oluşturma tamamen çalışmaz

**i) Next.js Versiyonu**
- `next@16.0.7` oldukça güncel (React 19 ile) — ekosistem kütüphanelerinin uyumluluğu doğrulanmalı

**j) `xlsx` Kütüphanesi**
- `xlsx@0.18.5` bilinen güvenlik açıkları içeren eski bir sürüm — güncellenmeli veya alternatif kullanılmalı

**k) Manuel DB Migration**
- `migration.sql` ve `migration_v2.sql` elle çalıştırılıyor; versiyonlama sistemi yok

---

## 8. Sonraki Adım Önerileri

### Öncelik 1 — Kritik Güvenlik Düzeltmeleri
1. **Şifre hash'leme**: bcrypt veya Argon2 ile müşteri şifrelerini hash'le
2. **Signed session token**: Cookie'lerde ham ID yerine JWT veya imzalı token kullan
3. **Supabase RLS**: Tüm tablolarda Row Level Security politikalarını gözden geçir
4. **Rate limiting**: `/api/realtime` ve auth endpoint'lerine rate limit ekle (örn. Upstash Redis)
5. **CORS kısıtlaması**: Gerçek origin whitelist mekanizması

### Öncelik 2 — Eksik Altyapı
6. **Demo Builder servisi**: Harici servisi production URL'i ile yapılandır veya uygulamanın içine taşı
7. **DB Migration aracı**: Prisma Migrate veya Supabase CLI migration kullan
8. **Environment validation**: Başlangıçta tüm zorunlu env değişkenlerini doğrula (zod veya @t3-oss/env-nextjs)

### Öncelik 3 — Müşteri Portalı
9. **Müşteri dashboard'u**: Kendi çağrı geçmişi, transkript görüntüleme
10. **Müşteri analitik**: Kullanım grafikleri, token tüketimi
11. **Self-serve onboarding**: Müşteri kayıt akışı

### Öncelik 4 — Ürün Özellikleri
12. **Ödeme entegrasyonu**: Stripe ile plan/fatura yönetimi (plan alanı zaten var)
13. **VoicePopup refactor**: Bileşeni küçük hook'lara ve alt bileşenlere böl (`useWebRTC`, `useAudioRecorder`, `useSession`)
14. **xlsx güncelleme**: Güvenli bir versiyon veya alternatif kütüphane
15. **E-posta bildirimleri**: Yeni müşteri kaydı, düşük bakiye uyarısı

### Öncelik 5 — Operasyonel Olgunluk
16. **Monitoring**: Sentry veya benzeri hata izleme
17. **Logging**: Yapılandırılmış log (session ID, müşteri ID, hata kodu)
18. **CI/CD**: Otomatik test ve deployment pipeline
19. **Load testing**: Eş zamanlı WebRTC bağlantısı kapasitesi testi

---

## Özet Tablo

| Kategori | Durum |
|----------|-------|
| Temel sesli AI widget | Çalışıyor |
| Admin paneli | Büyük ölçüde çalışıyor |
| Demo sistemi | Çalışıyor (harici servis bağımlı) |
| Müşteri portalı | Eksik |
| Güvenlik | Kritik eksikler var |
| Ödeme / Faturalandırma | Yok |
| Test coverage | Görünür test yok |
| Belgeleme | Minimal |
