import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type LegalDocumentLayoutProps = {
  title: string;
  children: ReactNode;
};

export function LegalDocumentLayout({ title, children }: LegalDocumentLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-200">
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="text-sm text-gray-400 hover:text-[#C9A84C] transition-colors"
          >
            ← Ana sayfa
          </Link>
          <span className="text-[#C9A84C] font-semibold text-sm" style={{ fontFamily: 'Cinzel, serif' }}>
            JustzRoyale
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 pb-16">
        <h1
          className="text-3xl md:text-4xl font-bold text-[#C9A84C] mb-2"
          style={{ fontFamily: 'Cinzel, serif' }}
        >
          {title}
        </h1>
        <p className="text-gray-500 text-sm mb-10">Son güncelleme: 26 Mart 2025</p>
        <div className="max-w-none space-y-10 text-[15px] leading-relaxed text-gray-300">
          {children}
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800 flex flex-wrap gap-4 text-sm">
          <Link to="/terms" className="text-[#C9A84C] hover:underline">
            Kullanım Şartları
          </Link>
          <Link to="/privacy" className="text-[#C9A84C] hover:underline">
            Gizlilik Politikası
          </Link>
          <Link to="/auth" className="text-gray-500 hover:text-gray-300">
            Giriş / Kayıt
          </Link>
        </div>
      </main>
    </div>
  );
}
