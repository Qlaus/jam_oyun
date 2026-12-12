# Kartopu: strateji oyunu

Game jam teması "kartopu". 8x8 ızgarada iki taraf kar toplayıp kare ele geçiriyor. Web tabanlı, düz HTML + CSS + JavaScript, derleme yok.

## Oyun kuralları
- Tahta 8x8, her karenin kar değeri 1-5, harita simetrik ve seed'li üretilir.
- Başlangıç yeri seçilir: yazı turayı kazanan ilk kareyi seçer; diğeri ona değmeyen (çapraz dahil), aynı satır ve sütunda olmayan bir kare seçer ve ilk turu o oynar (secondPickerMovesFirst). İkinci oynayan (ilk seçen) ilk turunda 1 fazladan hamle (secondMoverExtra) ve 3 kar bonus (secondMoverSnow) alır. Herkes 1 kare ve 5 karla başlar; yer seçerken saat işlemez.
- Gelir kare sayısına bağlı: her tur 2 + taban(kare sayısı × 0,2) kar (baseIncome, tileIncome). Harcanmayan kar birikir. Gelire kare değeri katmak enflasyon yaptı; ucuz saldırının geri al-ver döngüsünü taze kar kalkanı keser.
- Her tur 2 hamle (kare alma, saldırı ya da kar yuvarlama); hamleler bitince ya da alınacak kare kalmayınca sıra kendiliğinden geçer. "Turu bitir" ile erken bitirilir.
- Boş komşu kareyi alma maliyeti = kare değeri + 1. Rakip komşu karesine saldırı = kare değeri + 4. Fethedilen kare o tur gelir getirmez.
- Kuşatma: hedefe ilk komşuluktan sonraki her komşu kare fiyatı 1 düşürür (en az 1).
- Ezilen kar: saldırıyla alınan karenin değeri 2 düşer (en az 1). Kar yeniden birikir: kare 2 tur aynı sahipte kalınca her tur +1, asıl değerine (base) kadar. Böylece ucuz 1'leri toplayarak 33 kare yapılamaz.
- Taze kar kalkanı (freshShield): saldırıyla alınan kareye rakip bir sonraki turunda saldıramaz; kalkan sahibinin sırası gelince kalkar. Tahtada iç çerçeveyle görünür. Kalkansız ucuz saldırı bitmeyen geri al-ver döngüsüne yol açıyordu.
- Kar yuvarla (rollEnabled): kendi karene, sonra komşu (kenar) kendi karene tıkla; karın tamamı taşınır (kaynakta 1 kalır, hedef en fazla rollCap 8). 1 hamle, kar harcamaz. Asıl değer (base) de taşınır, böylece boşalan kare yeniden dolup kar yoktan var olmaz. Simülasyonda yuvarlayan yapay zekâ yuvarlamayana karşı %57 kazanıyor.
- Yapay zekâ bir adım ileri bakar (src/aieval.js): her eylemi ve turu bitirmeyi durum kopyasında dener, konumu kare farkı, gelir, kar, büyüme imkânı ve saldırıya açık kareler üzerinden puanlar. 'En ucuz' tarza %84, 'yayılmacı'ya %98, 'sadece saldırı'ya %53 kazanır.
- Ayar (varsayılan kapalı): donmuş sınır, rakibe komşu kareler gelir getirmez.
- Kazanma: 33+ kare ya da rakibin karesi kalmaması. Tur sınırı yok.
- Satranç saati: 3 dk geri sayım (ek süre 0); süresi biten kaybeder. Saat menüde, yer seçiminde, sıra geçişinde ve sekme gizliyken durur. Yapay zekânın düşünme süresi kendi saatinden düşer.
- Simülasyon (yapay zekâ vs yapay zekâ, 300 oyun): %100 bitiyor, medyan 36 tur, ilk hamleyi yapan %45 kazanıyor; hamlelerin %29'u saldırı, %32'si yuvarlama. Simülasyon her turda hamle hakkı bitene ya da yapay zekâ turu bitirene kadar oynatmalı (eskiden tura 1 hamle oynatan bir hata vardı).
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
