# Power-Up Sistemi Referans Dökümanı

## Power-Up Tipleri

### 1. Kahin Gözü (Oracle Eye)
**ID**: `kahin_gozu`

**Açıklama**: Sistemin seçeceği yönle ilgili ipucu verir.

**Etki**: 
- Sistemin seçeceği yöne komşu olan yönlerden birini gösterir
- Örnek: Sistem 2 numaralı yönü seçecekse, ipucu 1 veya 4 olabilir
- Kesin sonucu vermez, sadece olasılıkları daraltır

**Backend Response**:
```typescript
{
  powerUpHint: number // 0-4 arası komşu yön
}
```

**Kullanım Senaryosu**: Oyuncu daha iyi tahmin yapmak istediğinde

---

### 2. Demir Yumruk (Iron Fist)
**ID**: `demir_yumruk`

**Açıklama**: %30 ihtimalle kazanmayı garanti eder.

**Etki**:
- Normal oyun kurallarına göre kaybedilse bile %30 ihtimalle kazanç sağlar
- Kaleci aynı yönü seçse bile gol olabilir
- Tamamen rastgele, %30 şans

**Backend Logic**:
- Normal gol/kurtarış hesaplaması yapılır
- Eğer sonuç kayıpsa, %30 ihtimalle kazanca çevrilir

**Kullanım Senaryosu**: Yüksek risk, yüksek ödül durumları

---

### 3. Refleks (Reflex)
**ID**: `refleks`

**Açıklama**: Oyuncuya karar vermek için daha fazla zaman verir.

**Etki**:
- **Sadece UI etkisi** - Backend'de mantık yok
- Frontend'de karar verme süresi uzatılmalı
- Oyun sonucunu etkilemez

**Frontend Implementation Gerekli**:
```typescript
// Örnek: Normal 5 saniye yerine 8 saniye
const decisionTime = powerUp === 'refleks' ? 8000 : 5000;
```

**Kullanım Senaryosu**: Düşünmeye daha fazla zaman isteyen oyuncular

---

### 4. Şans Çantası (Lucky Bag)
**ID**: `sans_cantasi`

**Açıklama**: Kazancı rastgele bir çarpanla artırır.

**Etki**:
- Kazanç durumunda ödemeyi 1.1x ile 1.5x arasında artırır
- Combo çarpanından sonra uygulanır
- Sadece kazanç durumunda etkilidir

**Örnek Hesaplama**:
```
Bahis: 100 coin
Combo: 3x (2.2x çarpan)
Base Payout: 220 coin
Lucky Bag: 1.3x
Final Payout: 286 coin
```

**Kullanım Senaryosu**: Oyuncu kazanacağından eminse

---

## Yenileme Mekanizması

### 12 Saatlik Yenileme
- Power-up'lar her 12 saatte bir yenilenir
- `lastPowerUpRefreshAt` timestamp'i kontrol edilir
- Frontend `checkPowerUpRefresh` mutation'ını çağırmalı

### API Kullanımı

```typescript
// Power-up durumunu kontrol et
const status = await checkPowerUpRefresh({ userId });

if (status.refreshed) {
  // Power-up'lar yenilendi, kullanılabilir
  console.log("Power-up'lar hazır!");
} else {
  // Henüz yenilenmedi
  const hoursLeft = Math.ceil(status.timeUntilRefresh / (60 * 60 * 1000));
  console.log(`${hoursLeft} saat sonra yenilenecek`);
}
```

---

## Oyunda Kullanım

### Power-Up ile Oyun Oynama

```typescript
// Power-up olmadan
const result = await playPenaltyRound({
  userId: "user123",
  mode: "shooter",
  direction: 2,
  betAmount: 100
});

// Power-up ile
const result = await playPenaltyRound({
  userId: "user123",
  mode: "shooter",
  direction: 2,
  betAmount: 100,
  powerUp: "kahin_gozu" // veya diğer power-up'lar
});
```

### Response Yapısı

```typescript
{
  sessionId: string,
  mode: "shooter" | "keeper",
  playerChoice: number,
  systemChoice: number,
  isGoal: boolean,
  comboCount: number,
  payout: number,
  xpEarned: number,
  finalBalance: number,
  serverHash: string,
  serverSeed: string,
  powerUpHint?: number, // Sadece Kahin Gözü için
  message: string
}
```

---

## UI/UX Önerileri

### Power-Up Seçimi
1. Power-up'ları görsel ikonlarla göster
2. Her power-up için kısa açıklama tooltip'i
3. Kullanılabilir durumu göster (aktif/pasif)
4. Yenileme süresini countdown ile göster

### Kahin Gözü Gösterimi
```typescript
if (result.powerUpHint !== undefined) {
  // İpucu yönünü vurgula
  highlightDirection(result.powerUpHint);
  showMessage("İpucu: Sistem bu yönlerden birini seçebilir!");
}
```

### Demir Yumruk Animasyonu
```typescript
if (powerUp === 'demir_yumruk' && result.isGoal) {
  // Özel kazanç animasyonu
  showIronFistAnimation();
  showMessage("💪 Demir Yumruk etkisi! Gol!");
}
```

### Şans Çantası Gösterimi
```typescript
if (powerUp === 'sans_cantasi' && result.isGoal) {
  // Bonus çarpan göster
  const bonusAmount = result.payout - basePayout;
  showMessage(`🎁 Şans Çantası bonusu: +${bonusAmount} coin!`);
}
```

---

## Validasyon

### Frontend Validasyonu
```typescript
const validPowerUps = ['kahin_gozu', 'demir_yumruk', 'refleks', 'sans_cantasi'];

function isValidPowerUp(powerUp: string): boolean {
  return validPowerUps.includes(powerUp);
}

// Kullanmadan önce kontrol et
if (selectedPowerUp && !isValidPowerUp(selectedPowerUp)) {
  showError("Geçersiz power-up seçimi!");
  return;
}
```

### Yenileme Kontrolü
```typescript
async function canUsePowerUp(userId: string): Promise<boolean> {
  const status = await checkPowerUpRefresh({ userId });
  return status.refreshed || status.timeUntilRefresh <= 0;
}
```

---

## Test Senaryoları

### Manuel Test Adımları

1. **Kahin Gözü Testi**
   - Power-up'ı seç
   - Oyunu oyna
   - Response'da `powerUpHint` olduğunu kontrol et
   - İpucunun 0-4 arasında olduğunu doğrula

2. **Demir Yumruk Testi**
   - Power-up'ı seç
   - Aynı yönü seç (normalde kayıp)
   - Bazen kazanç olduğunu gözlemle (~%30)

3. **Refleks Testi**
   - Power-up'ı seç
   - Karar verme süresinin uzadığını kontrol et
   - Oyun sonucunun normal olduğunu doğrula

4. **Şans Çantası Testi**
   - Power-up'ı seç
   - Kazanç durumunda payout'un arttığını kontrol et
   - Artışın %10-50 arasında olduğunu doğrula

5. **Yenileme Testi**
   - Power-up kullan
   - 12 saat bekle (veya timestamp'i manuel değiştir)
   - `checkPowerUpRefresh` çağır
   - Yenilendiğini doğrula

---

## Hata Durumları

### Geçersiz Power-Up
```
Error: "Geçersiz power-up tipi"
```
**Çözüm**: Sadece geçerli power-up ID'lerini kullan

### Power-Up Henüz Yenilenmedi
```
// Backend hata vermez, ama frontend kontrol etmeli
if (!canUsePowerUp) {
  showError("Power-up'lar henüz hazır değil!");
}
```

---

## Notlar

1. **Reflex**: Sadece UI etkisi, backend'de mantık yok
2. **Combo ile Birlikte**: Power-up'lar combo sistemiyle birlikte çalışır
3. **Provably Fair**: Power-up'lar hash sistemini etkilemez
4. **Balance**: Tüm power-up'lar ~%95 RTP hedefini koruyacak şekilde dengelenmiştir
