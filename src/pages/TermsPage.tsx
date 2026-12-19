import { LegalDocumentLayout } from './legal/LegalDocumentLayout';

export default function TermsPage() {
  return (
    <LegalDocumentLayout title="Kullanım Şartları">
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">1. Hizmetin niteliği</h2>
        <p>
          JustzRoyale yalnızca eğlence amaçlı bir sosyal casino platformudur. Platformda sunulan oyunlar ve
          sanal coinler gerçek para ile oynanmaz; kazanılan veya kaybedilen sanal bakiyelerin gerçek dünyada
          nakit karşılığı yoktur ve herhangi bir ödeme yapılmaz.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">2. Yaş sınırı</h2>
        <p>
          Hizmeti kullanmak için en az 18 yaşında olmanız gerekir. Kayıt sırasında reşit olduğunuzu beyan
          edersiniz. Yaş şartını sağlamayanların hesabı sonlandırılabilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">3. Sanal coinler</h2>
        <p>
          Coin ve benzeri sanal birimler yalnızca platform içi eğlence için kullanılır; gerçek para değeri
          taşımaz, satılamaz, iade edilemez ve yasal ödeme aracı olarak kabul edilmez.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">4. Kullanıcı yükümlülükleri</h2>
        <p>
          Hesabınızın güvenliğinden siz sorumlusunuz. Hile, bot, hesap paylaşımı veya kurallara aykırı
          davranışlar hesabın askıya alınmasına veya kapatılmasına yol açabilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">5. Değişiklikler</h2>
        <p>
          Bu şartlar güncellenebilir. Önemli değişikliklerde platform üzerinden bilgilendirme yapılabilir.
          Hizmeti kullanmaya devam etmeniz, güncel şartları kabul ettiğiniz anlamına gelir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">6. İletişim</h2>
        <p>
          Sorularınız için Gizlilik Politikası ve iletişim kanallarımız üzerinden bize ulaşabilirsiniz.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
