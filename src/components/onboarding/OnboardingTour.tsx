import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * OnboardingTour Component
 *
 * 3-screen onboarding flow shown after first registration.
 * Requirements: 28.1-28.10
 */

interface OnboardingStep {
  id: string;
  icon: string;
  title: string;
  description: string;
  highlight?: string;
}

const STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    icon: '🎉',
    title: 'JustzRoyale\'a Hoş Geldin!',
    description:
      'Hesabın oluşturuldu ve 1,000 coin hesabına yüklendi. Gerçek para kullanmadan eğlenceli casino deneyimini yaşa!',
    highlight: '1,000 🪙 Coin Kazandın!',
  },
  {
    id: 'daily_bonus',
    icon: '🎁',
    title: 'Günlük Bonus Seni Bekliyor',
    description:
      'Her gün giriş yaptığında ücretsiz coin kazan. Ard arda giriş yaparak streak bonusunu artır. 7 günlük streak\'de özel ödüller!',
    highlight: 'Her Gün Ücretsiz Coin',
  },
  {
    id: 'tournaments',
    icon: '🏆',
    title: 'Turnuvalara Katıl',
    description:
      'Haftalık ve aylık turnuvalarda diğer oyuncularla yarış. Liderlik tablosunda yükseldikçe büyük ödüller kazan!',
    highlight: 'Büyük Ödüller Seni Bekliyor',
  },
];

interface OnboardingTourProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const step = STEPS[currentStep];
  const isLast = currentStep === STEPS.length - 1;

  const next = () => {
    if (isLast) {
      onComplete();
    } else {
      setCurrentStep((s) => s + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        {/* Step Dots */}
        <div className="flex justify-center gap-2 pt-5 pb-2">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === currentStep
                  ? 'w-8 bg-[#C9A84C]'
                  : i < currentStep
                  ? 'w-2 bg-[#C9A84C]/50'
                  : 'w-2 bg-gray-700'
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="px-8 py-6 text-center space-y-4"
          >
            <div className="text-7xl">{step.icon}</div>
            <h2 className="text-2xl font-bold text-white">{step.title}</h2>
            <p className="text-gray-400 text-sm leading-relaxed">{step.description}</p>
            {step.highlight && (
              <div className="inline-block bg-[#C9A84C]/20 border border-[#C9A84C]/40 text-[#C9A84C] font-semibold px-4 py-2 rounded-full text-sm">
                ✨ {step.highlight}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Actions */}
        <div className="px-8 pb-8 flex flex-col gap-3">
          <button
            onClick={next}
            className="w-full py-3 bg-[#C9A84C] hover:bg-yellow-500 text-gray-900 font-bold rounded-xl transition-colors"
          >
            {isLast ? '🚀 Başla!' : 'Devam Et →'}
          </button>
          <button
            onClick={onSkip}
            className="w-full py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
          >
            Atla
          </button>
        </div>
      </motion.div>
    </div>
  );
};
