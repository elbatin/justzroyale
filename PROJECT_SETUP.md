# JustzRoyale - Proje Kurulum Dokümantasyonu

## Tamamlanan Kurulum Adımları

### 1. Temel Teknolojiler
- ✅ Vite + React + TypeScript (Mevcut)
- ✅ Tailwind CSS v4 (Yeni PostCSS plugin ile)
- ✅ Convex Backend & Database
- ✅ Convex Auth (Email + Google OAuth)
- ✅ Zustand State Management
- ✅ Framer Motion Animations
- ✅ React Router DOM

### 2. Klasör Yapısı

```
src/
├── components/
│   ├── auth/           # Giriş, kayıt, doğrulama bileşenleri
│   ├── games/
│   │   ├── blackjack/  # Blackjack oyun bileşenleri
│   │   ├── slot/       # Slot makinesi bileşenleri
│   │   └── penalty/    # Penaltı oyunu bileşenleri
│   ├── dashboard/      # Ana sayfa bileşenleri
│   ├── profile/        # Profil ve ayarlar
│   ├── leaderboard/    # Sıralama tabloları
│   ├── tournaments/    # Turnuva bileşenleri
│   ├── admin/          # Admin panel
│   ├── ui/             # Ortak UI bileşenleri (Button, Card, Modal)
│   └── layout/         # Layout bileşenleri (Navbar, Sidebar)
├── stores/             # Zustand stores
│   ├── authStore.ts    # Kimlik doğrulama state
│   ├── gameStore.ts    # Oyun state
│   └── uiStore.ts      # UI state (toasts, sidebar)
├── hooks/              # Custom React hooks
├── lib/                # Utility fonksiyonlar
│   ├── formatters.ts   # Sayı, tarih formatlama
│   ├── validators.ts   # Client-side validasyon
│   └── constants.ts    # Sabitler (XP, coin miktarları, limitler)
├── types/              # TypeScript type definitions
│   └── index.ts        # Ortak tipler
└── pages/              # Route pages
    └── HomePage.tsx    # Ana sayfa

convex/
├── auth.config.ts      # Convex Auth konfigürasyonu (Email + Google)
├── schema.ts           # Database schema (users tablosu)
└── http.ts             # HTTP routes (auth endpoints)
```

### 3. Konfigürasyon Dosyaları

#### Tailwind CSS (tailwind.config.js)
- Gold renk paleti (#C9A84C)
- Font aileleri: Cinzel (heading), Inter (body), JetBrains Mono (mono)
- Responsive breakpoints

#### Convex
- Proje oluşturuldu: `justzroyale`
- Auth providers: Email (Password) + Google OAuth
- Schema: Users tablosu temel alanlarla

#### Zustand Stores
- `authStore`: Kullanıcı kimlik doğrulama
- `gameStore`: Aktif oyun state
- `uiStore`: Toast bildirimleri, sidebar state

### 4. Oluşturulan Dosyalar

#### UI Components
- `Button.tsx`: Framer Motion animasyonlu buton (4 variant, 4 size)

#### Pages
- `HomePage.tsx`: Ana sayfa template

#### Utilities
- `constants.ts`: Oyun sabitleri (bahis limitleri, XP miktarları, seviyeler)
- `formatters.ts`: Coin, tarih, zaman formatlama fonksiyonları

#### Types
- `index.ts`: UserRole, UserStatus, GameType, TransactionType, User interface

### 5. Kurulu Paketler

```json
{
  "dependencies": {
    "react": "^19.2.4",
    "react-dom": "^19.2.4",
    "convex": "latest",
    "@convex-dev/auth": "latest",
    "zustand": "latest",
    "framer-motion": "latest",
    "react-router-dom": "latest"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "latest",
    "tailwindcss": "latest",
    "postcss": "latest",
    "@types/react-router-dom": "latest"
  }
}
```

## Sonraki Adımlar

### Task 2: Kullanıcı Kayıt ve Kimlik Doğrulama
- [ ] Email/password kayıt formu
- [ ] Google OAuth entegrasyonu
- [ ] Email doğrulama kodu sistemi
- [ ] Login/logout fonksiyonları
- [ ] JWT token yönetimi

### Task 3: Rol Tabanlı Yetkilendirme
- [ ] Rol kontrol middleware
- [ ] Admin panel erişim kontrolü
- [ ] Rol atama fonksiyonları

### Task 4: Coin Ekonomisi
- [ ] Transaction sistemi
- [ ] Günlük bonus
- [ ] Ücretsiz spin
- [ ] Görev sistemi

## Geliştirme Komutları

```bash
# Development server
npm run dev

# Build
npm run build

# Convex dev (backend)
npx convex dev

# Lint
npm run lint
```

## Ortam Değişkenleri

`.env.local` dosyası Convex tarafından otomatik oluşturuldu:
- `VITE_CONVEX_URL`: Convex client URL
- `VITE_CONVEX_SITE_URL`: Convex HTTP actions URL
- `CONVEX_DEPLOYMENT`: Deployment adı

Google OAuth için eklenecek:
- `AUTH_GOOGLE_CLIENT_ID`
- `AUTH_GOOGLE_CLIENT_SECRET`
