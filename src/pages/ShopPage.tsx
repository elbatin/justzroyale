import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AppShell from '../components/layout/AppShell';
import { useAuthStore } from '../stores/authStore';
import { useCosmeticsStore } from '../stores/cosmeticsStore';
import { useLang } from '../lib/i18n';
import { MOCK_SHOP_ITEMS, type ShopItem } from '../lib/mockData';

const RARITY_COLORS: Record<string, string> = {
  common: 'bg-gray-600 text-gray-300',
  rare: 'bg-blue-600 text-blue-100',
  epic: 'bg-purple-600 text-purple-100',
  legendary: 'bg-orange-600 text-orange-100',
};

const CATEGORY_ICONS: Record<string, string> = {
  frame: '🖼️',
  effect: '💫',
  username: '✨',
};

type ShopNotice = { variant: 'success' | 'error'; title: string; message: string };

function ItemPreview({ item }: { item: ShopItem }) {
  const colors: Record<string, string> = {
    frame_gold: '#FFD700', frame_diamond: '#67E8F9', frame_fire: '#F97316', frame_neon: '#A855F7',
  };
  const color = colors[item.id] ?? '#C9A84C';
  if (item.category === 'frame') {
    return (
      <div className="w-full h-24 rounded-lg flex items-center justify-center bg-gray-900">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-2xl"
          style={{ border: `3px solid ${color}`, boxShadow: `0 0 12px ${color}55`, background: 'radial-gradient(circle at 30% 30%, #2a2a3e, #111)' }}
        >
          👤
        </div>
      </div>
    );
  }
  if (item.category === 'effect') {
    const effectColors: Record<string, string> = { effect_fire: 'from-red-900/60', effect_stars: 'from-yellow-900/60', effect_lightning: 'from-blue-900/60' };
    return (
      <div className={`w-full h-24 rounded-lg flex flex-col items-center justify-center bg-gradient-to-br ${effectColors[item.id] ?? 'from-gray-800'} to-gray-900 gap-1`}>
        <span className="text-3xl animate-bounce">{item.preview}</span>
      </div>
    );
  }
  if (item.category === 'username') {
    const gradients: Record<string, string> = { username_rainbow: 'linear-gradient(90deg,#FF0080,#FF8C00,#FFD700,#00FF80,#00BFFF)', username_gold: 'linear-gradient(90deg,#FFD700,#FFA500)' };
    return (
      <div className="w-full h-24 rounded-lg flex items-center justify-center bg-gray-900">
        <span
          className="text-xl font-bold"
          style={{ background: gradients[item.id] ?? '#C9A84C', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
        >
          Oyuncu123
        </span>
      </div>
    );
  }
  return (
    <div className="w-full h-24 rounded-lg flex items-center justify-center bg-gray-900 text-4xl">
      {item.preview}
    </div>
  );
}

export default function ShopPage() {
  const { user, purchaseItem, equipItem } = useAuthStore();
  const { setEquipped } = useCosmeticsStore();
  const { t, lang } = useLang();
  const [notice, setNotice] = useState<ShopNotice | null>(null);
  const [activeCategory, setActiveCategory] = useState<'frame' | 'effect' | 'username'>('frame');

  const dismissNotice = useCallback(() => setNotice(null), []);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(dismissNotice, 4000);
    return () => window.clearTimeout(id);
  }, [notice, dismissNotice]);

  if (!user) return null;

  const categories: Array<{ key: 'frame' | 'effect' | 'username'; label: string }> = [
    { key: 'frame', label: t('frames') },
    { key: 'effect', label: t('effects') },
    { key: 'username', label: t('usernameStyles') },
  ];

  const items = MOCK_SHOP_ITEMS.filter((i) => i.category === activeCategory);

  const handlePurchase = (item: ShopItem) => {
    const result = purchaseItem(item.id, item.price);
    if (result.success) {
      equipItem(item.id, item.category);
      setEquipped({ [item.category]: item.id } as any);
      setNotice({
        variant: 'success',
        title: lang === 'tr' ? 'Satın alındı!' : 'Purchased!',
        message: lang === 'tr' ? `${item.name} envanterine eklendi.` : `${item.nameEn} added to your inventory.`,
      });
    } else {
      setNotice({
        variant: 'error',
        title: lang === 'tr' ? 'İşlem başarısız' : 'Failed',
        message: result.error ?? (lang === 'tr' ? 'Yetersiz bakiye' : 'Insufficient balance'),
      });
    }
  };

  const handleEquip = (item: ShopItem) => {
    equipItem(item.id, item.category);
    setEquipped({ [item.category]: item.id } as any);
    setNotice({
      variant: 'success',
      title: lang === 'tr' ? 'Uygulandı!' : 'Equipped!',
      message: lang === 'tr' ? `${item.name} aktif.` : `${item.nameEn} is now active.`,
    });
  };

  const rarityLabel = (r: string) => {
    if (lang === 'tr') {
      const map: Record<string, string> = { common: 'Yaygın', rare: 'Nadir', epic: 'Efsanevi', legendary: 'Efsane' };
      return map[r] ?? r;
    }
    return r.charAt(0).toUpperCase() + r.slice(1);
  };

  return (
    <AppShell title={t('shopTitle')}>
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={dismissNotice}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl"
            >
              <div className={`px-5 py-4 ${notice.variant === 'success' ? 'bg-gradient-to-r from-[#C9A84C]/20 to-transparent' : 'bg-gradient-to-r from-red-500/15 to-transparent'}`}>
                <div className="text-2xl mb-1">{notice.variant === 'success' ? '✅' : '⚠️'}</div>
                <h2 className="text-lg font-bold text-white">{notice.title}</h2>
                <p className="mt-2 text-sm text-gray-300">{notice.message}</p>
              </div>
              <div className="flex justify-end border-t border-white/5 bg-black/20 px-4 py-3">
                <button type="button" onClick={dismissNotice} className="rounded-xl bg-[#C9A84C] px-5 py-2 text-sm font-bold text-gray-900 hover:bg-[#E5C76B]">
                  {lang === 'tr' ? 'Tamam' : 'OK'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">🛍️ {t('shopTitle')}</h1>
          <p className="text-gray-400 text-sm">
            {lang === 'tr' ? 'Profilinizi kişiselleştirmek için kozmetik ürünler satın alın' : 'Buy cosmetic items to personalize your profile'}
          </p>
        </div>

        {/* Balance */}
        <div className="bg-gray-800 rounded-xl p-4 mb-6 flex items-center justify-between">
          <span className="text-gray-300">{t('balance')}:</span>
          <span className="text-2xl font-bold text-[#C9A84C]">{user.coins.toLocaleString('tr-TR')} 🪙</span>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors border ${
                activeCategory === cat.key
                  ? 'bg-[#C9A84C] text-gray-900 border-[#C9A84C]'
                  : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white hover:border-gray-600'
              }`}
            >
              <span>{CATEGORY_ICONS[cat.key]}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Items grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item) => {
            const owned = user.purchasedItems.includes(item.id);
            const equipped = user.equippedItems[item.category as 'frame' | 'username' | 'effect'] === item.id;
            const canAfford = user.coins >= item.price;
            return (
              <motion.div
                key={item.id}
                layout
                whileHover={{ y: -4 }}
                className={`bg-gray-800 rounded-xl overflow-hidden border transition-colors ${
                  equipped ? 'border-[#C9A84C] bg-[#C9A84C]/5' : 'border-gray-700 hover:border-[#C9A84C]/40'
                }`}
              >
                <div className="relative">
                  <ItemPreview item={item} />
                  {equipped && (
                    <div className="absolute top-2 right-2 bg-[#C9A84C] text-gray-900 text-[10px] px-2 py-0.5 rounded-full font-bold">
                      📌 {lang === 'tr' ? 'Aktif' : 'Active'}
                    </div>
                  )}
                </div>

                <div className="p-3">
                  <h3 className="text-sm font-semibold text-white mb-1.5">
                    {lang === 'tr' ? item.name : item.nameEn}
                  </h3>
                  <p className="text-xs text-gray-500 mb-2">
                    {lang === 'tr' ? item.description : item.descriptionEn}
                  </p>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${RARITY_COLORS[item.rarity]}`}>
                      {rarityLabel(item.rarity)}
                    </span>
                    <span className="text-sm font-bold text-[#C9A84C]">
                      {item.price.toLocaleString('tr-TR')} 🪙
                    </span>
                  </div>

                  {owned ? (
                    equipped ? (
                      <div className="w-full py-2 rounded-lg text-sm bg-[#C9A84C]/15 text-[#C9A84C] font-semibold text-center">
                        ✓ {t('equipped')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEquip(item)}
                        className="w-full py-2 rounded-lg text-sm bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors"
                      >
                        {t('equip')}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePurchase(item)}
                      disabled={!canAfford}
                      className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors ${
                        canAfford ? 'bg-[#C9A84C] hover:bg-[#E5C76B] text-gray-900' : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford
                        ? t('buy')
                        : lang === 'tr'
                          ? `${(item.price - user.coins).toLocaleString('tr-TR')} 🪙 eksik`
                          : `Need ${(item.price - user.coins).toLocaleString('en-US')} more 🪙`}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}