import { LegalDocumentLayout } from './legal/LegalDocumentLayout';

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout title="Gizlilik Politikası (KVKK uyumlu özet)">
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Veri sorumlusu</h2>
        <p>
          Bu politika, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) çerçevesinde, JustzRoyale
          platformunda işlenen kişisel verilerinize ilişkin olarak hazırlanmış özet bir bilgilendirme metnidir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">İşlenen veriler</h2>
        <p>
          Kayıt ve hesap yönetimi için e-posta adresi, kullanıcı adı, şifre (güvenli biçimde saklanır),
          oyun ve platform kullanımına ilişkin teknik ve istatistiksel veriler (ör. oturum, IP adresi
          güvenlik amaçlı sınırlı süreyle) işlenebilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">İşleme amaçları</h2>
        <p>
          Verileriniz; hizmetin sunulması, hesabınızın güvenliği, dolandırıcılığın önlenmesi, yasal
          yükümlülüklerin yerine getirilmesi, destek taleplerinin yanıtlanması ve — açık rızanız veya
          mevzuat gereği olduğu ölçüde — iletişim ve iyileştirme amaçlarıyla işlenebilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Hukuki sebep</h2>
        <p>
          İşleme; sözleşmenin kurulması ve ifası, meşru menfaat (güvenlik ve hizmet kalitesi), açık rıza
          veya kanunda öngörülen diğer hukuki sebeplere dayanabilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Aktarım</h2>
        <p>
          Verileriniz, hizmet alınan altyapı ve e-posta sağlayıcıları gibi yurt içi/yurt dışı iş ortaklarına,
          yalnızca hizmetin gerektirdiği ölçüde ve KVKK ile uyumlu sözleşmeler çerçevesinde aktarılabilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Saklama süresi</h2>
        <p>
          Veriler, işleme amacının gerektirdiği süre ve yasal zamanaşımı süreleri boyunca saklanır; süre
          sonunda silinir, yok edilir veya anonim hale getirilir.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Haklarınız (KVKK md. 11)</h2>
        <p>
          Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını
          ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı
          üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme, KVKK&apos;da öngörülen
          şartlar çerçevesinde silinmesini veya yok edilmesini isteme, düzeltme/silme işlemlerinin
          aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemler ile analiz edilmesi
          suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle
          zararın giderilmesini talep etme haklarına sahipsiniz.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Başvuru</h2>
        <p>
          Taleplerinizi platform üzerinden veya veri sorumlusunun iletişim adresine iletebilirsiniz. Başvurular
          yasal süreler içinde sonuçlandırılır.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
