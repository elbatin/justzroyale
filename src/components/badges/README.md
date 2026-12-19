# Badge UI Components

Badge UI bileşenleri, kullanıcıların kazandığı rozetleri görüntülemek ve yeni rozet kazanıldığında bildirim göstermek için kullanılır.

## Components

### BadgeDisplay

Tek bir rozeti kazanılmış veya kilitli durumda gösterir.

**Props:**
- `badge`: Rozet bilgileri (id, name, description, category, iconUrl, isEarned, earnedAt)
- `size`: Rozet boyutu ('sm' | 'md' | 'lg') - varsayılan: 'md'
- `showDetails`: Detayları göster (boolean) - varsayılan: false

**Özellikler:**
- Kazanılmış rozetler tam renkli gösterilir
- Kilitli rozetler gri tonlarda ve kilit ikonu ile gösterilir
- Hover animasyonu (kazanılmış rozetler için)
- Parıltı efekti (kazanılmış rozetler için)

**Kullanım:**
```tsx
import { BadgeDisplay } from '@/components/badges';

<BadgeDisplay
  badge={{
    id: 'ilk_el',
    name: 'İlk El',
    description: 'İlk blackjack oyununu oynadın',
    category: 'game',
    iconUrl: '/badges/ilk_el.svg',
    isEarned: true,
    earnedAt: Date.now(),
  }}
  size="md"
  showDetails
/>
```

### BadgeUnlockNotification

Yeni rozet kazanıldığında gösterilen popup bildirimi.

**Props:**
- `badge`: Kazanılan rozet bilgileri (id, name, description, iconUrl, xpReward) veya null
- `onClose`: Bildirimi kapatma fonksiyonu

**Özellikler:**
- Tam ekran overlay ile backdrop blur
- Animasyonlu rozet gösterimi (scale ve rotation)
- Parçacık efektleri
- XP ödülü gösterimi
- 5 saniye sonra otomatik kapanma
- Manuel kapatma butonu

**Kullanım:**
```tsx
import { BadgeUnlockNotification } from '@/components/badges';
import { useState } from 'react';

function MyComponent() {
  const [unlockedBadge, setUnlockedBadge] = useState(null);

  return (
    <BadgeUnlockNotification
      badge={unlockedBadge}
      onClose={() => setUnlockedBadge(null)}
    />
  );
}
```

### BadgeCollection

Kullanıcının tüm rozet koleksiyonunu grid layout ile gösterir.

**Props:**
- `badges`: Rozet dizisi
- `columns`: Grid sütun sayısı (3 | 4 | 5 | 6) - varsayılan: 4

**Özellikler:**
- Responsive grid layout
- Kategori filtreleme (Tümü, Oyun, Sosyal, Sadakat, Gizli)
- İlerleme çubuğu (kazanılan/toplam)
- Rozet detaylarını görüntüleme (tıklama ile)

**Kullanım:**
```tsx
import { BadgeCollection } from '@/components/badges';

<BadgeCollection
  badges={userBadges}
  columns={4}
/>
```

## Convex Integration

Badge bileşenleri, Convex backend ile entegre çalışır:

```tsx
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { BadgeCollection } from '@/components/badges';

function BadgesPage() {
  const userId = useCurrentUserId();
  const badges = useQuery(api.badges.getUserBadgeCollection, { userId });

  if (!badges) return <div>Yükleniyor...</div>;

  return <BadgeCollection badges={badges} />;
}
```

## Styling

Bileşenler Tailwind CSS kullanır ve projenin tema renklerini (gold, gray) kullanır:
- Primary color: `gold` (#C9A84C)
- Background: `gray-900`, `gray-800`
- Text: `gold`, `gray-300`, `gray-400`

## Animations

Framer Motion kullanılarak animasyonlar eklendi:
- Scale ve rotation animasyonları
- Parçacık efektleri
- Fade in/out geçişleri
- Hover efektleri

## Requirements

Bu bileşenler aşağıdaki gereksinimleri karşılar:
- **5.4**: Badge görünürlüğü (kazanılmış/kilitli)
- **5.10**: Badge koleksiyonu görüntüleme
- **5.11**: Badge kazanma bildirimleri

## Testing

Bileşenler için unit testler mevcuttur:
```bash
npm test -- src/components/badges
```
