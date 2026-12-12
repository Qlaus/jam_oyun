# Kartopu: strateji oyunu

Game jam teması "kartopu". 8x8 ızgarada iki taraf kar toplayıp kare ele geçiriyor. Web tabanlı, düz HTML + CSS + JavaScript, derleme yok.

## Oyun kuralları
- Tahta 8x8, her karenin kar değeri 1-5, harita simetrik ve seed'li üretilir.
- Başlangıç yeri seçilir: yazı turayı kazanan ilk kareyi seçer; diğeri ona değmeyen (çapraz dahil), aynı satır ve sütunda olmayan bir kare seçer ve ilk hamleyi o yapar (secondPickerMovesFirst; simülasyonda ilk hamle yer seçmekten değerli çıktı: ilk seçen %33-40 kazanıyor, ayar kapalıyken %67-78). Herkes 1 kare ve 5 karla başlar; yer seçerken saat işlemez.
- Sıra başında gelir = 2 + sahip olunan karelerin değer toplamının yarısı (aşağı yuvarlanır). Harcanmayan kar birikir.
- Satranç gibi her sırada tek hamle (kare alma ya da saldırı); hamleden sonra sıra kendiliğinden geçer. "Pas geç" ile kar biriktirilir; alınacak kare yoksa sıra kendiliğinden geçer.
- Boş komşu kareyi alma maliyeti = kare değeri + 1. Rakip komşu karesine saldırı = kare değeri + 3. Fethedilen kare o tur gelir getirmez.
- Kuşatma: hedefe ilk komşuluktan sonraki her komşu kare fiyatı 1 düşürür (en az 1).
- Ezilen kar: saldırıyla alınan karenin değeri 2 düşer (en az 1). Kar yeniden birikir: kare 2 tur aynı sahipte kalınca her tur +1, asıl değerine (base) kadar. Böylece ucuz 1'leri toplayarak 33 kare yapılamaz.
- Yapay zekâ kare sayısını da puanlar (tileWeight) ve rakip 33'e yaklaşınca saldırır; 'en ucuzu topla' stratejisine karşı simülasyonda 300/300 kazandı.
- Ayar (varsayılan kapalı): donmuş sınır, rakibe komşu kareler gelir getirmez.
- Buz tutar: saldırıyla 3 kez (iceAfter) el değiştiren kare buzlanır, artık saldırılamaz. Başa baş kilitlenmeyi kırar.
- Kazanma: 33+ kare, rakibin karesi kalmaması, ya da iki tarafın da alabileceği/saldırabileceği kare kalmayınca en çok kare (eşitse toplam değer, o da eşitse berabere). Tur sınırı yok.
- Satranç saati: 3 dk geri sayım (ek süre 0); süresi biten kaybeder. Saat menüde, yer seçiminde, sıra geçişinde ve sekme gizliyken durur. Yapay zekânın düşünme süresi kendi saatinden düşer.
- Simülasyon (buzla): 300/300 oyun bitiyor, Mavi/Turuncu 143/157, yazı turayı kazanan %48-50, medyan 83 tur, hiçbir kare 3'ten fazla el değiştirmiyor.
- Denge simülasyonla ayarlandı; bir sayıyı değiştirirsen yapay zekâya karşı yapay zekâ simülasyonuyla yeniden ölç.
- Tüm sayılar src/config.js içinde; kodda sihirli sayı yok.

## Kod kuralları
- Framework, bundler ve npm bağımlılığı yok. ES modülleri kullan.
- src/rules.js, src/state.js ve src/ai.js DOM'a ve canvas'a asla dokunmaz.
- src/render.js durumu sadece okur, değiştirmez. src/effects.js sadece geçici görsel efektleri tutar, oyun durumu değildir.
- Eski tarayıcılarda olmayan API kullanma (ör. ctx.roundRect, structuredClone, CSS inset/dvh); her değişiklikten sonra bunları silerek test et.
- Durum JSON'a çevrilebilir düz bir nesnedir.
- Bir dosya 250 satırı geçmesin. Yorumlar Türkçe, değişken ve fonksiyon adları İngilizce.
- Tüm yolları göreli yaz (./src/...), mutlak yol (/src/...) kullanma.
- Çalıştırma: python3 -m http.server 8000 ve localhost:8000

## Çalışma şekli
- Her istekte önce ne yapacağını 3 maddede yaz, sonra kodu yaz.
- Her adım sonunda oyun çalışır durumda kalsın; yarım bırakılmış özellik bırakma.
- Mantık için tarayıcı konsolundan çağrılabilen window.__debug nesnesi ekle (durumu yazdır, tahtayı sıfırla, kar ver).
- İstenmeyen özellik ekleme. Belirsizse önce sor.
