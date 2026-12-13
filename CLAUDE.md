# Kartopu: strateji oyunu

Game jam teması "kartopu". 8x8 ızgarada iki taraf kar toplayıp kare ele geçiriyor. Web tabanlı, düz HTML + CSS + JavaScript, derleme yok.

## Oyun kuralları (değer modeli, dal claude/deger-modeli)
- Bu dalda kar parası yok: kar karelerin içinde durur (karenin değeri = içindeki kar). Ana dal (claude/jolly-darwin-aqooia) eski gelir modelini tutar.
- Tahta 8x8, her karenin asıl değeri (base) 1-5, harita simetrik ve seed'li üretilir.
- Başlangıç yeri seçilir: yazı turayı kazanan ilk kareyi seçer; diğeri ona değmeyen (çapraz dahil), aynı satır ve sütunda olmayan bir kare seçer ve ilk turu o oynar. Başlangıç karesinde en az 6 kar olur (startValue). İkinci oynayana bonus yok (secondMoverValue 0, secondMoverExtra 0): simülasyonda ilk hamleyi yapan %45 kazanıyor.
- Kare alma (boş ya da rakip, aynı kural): kendi karenden komşu (kenar) kareye. Hedefin değeri kadar kar ödenir (kuşatma: ilk komşudan sonraki her komşu kare bedeli 1 düşürür, en az 1), kaynakta 1 kalır, kalan kar yeni kareye geçer; kalan en az 1 olmalı. Örnek: 6 → 3 alırsa kaynak 1, yeni kare 2.
- Kar yuvarla: kendi karenden komşu kendi karene karın tamamı taşınır (kaynakta 1 kalır, hedef en fazla rollCap 8). Asıl değer taşınmaz.
- Büyüme: asıl değerinin altındaki kendi kareler her tur 1 dolar (regrowAfter 1). Yeni kar yalnız buradan gelir; çok kare = çok dolum. Rulo ve kare alma kaynağı boşaltır, boşalan kare yeniden dolar.
- Taze kar kalkanı: saldırıyla alınan kareye rakip bir sonraki turunda saldıramaz. Kalkansız %88 bitiyor, aynı kare 65 kez el değiştiriyor.
- Her tur 2 hamle (kare alma ya da yuvarlama); hamleler bitince ya da yapılacak hamle kalmayınca sıra kendiliğinden geçer. "Turu bitir" ile erken bitirilir.
- Tıklama: kendi kareni seç, sonra komşu kareye tıkla (boş/rakip: kare al, kendi: yuvarla). Kaynak seçmeden hedefe tıklarsan en çok kar taşıyacak komşu karen kullanılır.
- Kazanma: 33+ kare ya da rakibin karesi kalmaması. Satranç saati 3 dk.
- Yapay zekâ bir adım ileri bakar (src/aieval.js): kare farkı, dolacak kare sayısı, toplam kar, alınabilir boş kareler ve rakibin alabileceği kareler. 'Sadece saldırı'ya 64/36, yuvarlamayan tarzların hepsine ~%95+ kazanır; yuvarlamak bu modelin özü.
- Simülasyon (yapay zekâ vs yapay zekâ, 300 oyun): %100 bitiyor, medyan 43 tur, ilk hamle %45, saldırı %36, yuvarlama %34. Oyun uzun: 3 dakikalık saatle insan için hamle başına ~2 sn kalıyor.
- Denge simülasyonla ayarlandı; bir sayıyı değiştirirsen yapay zekâya karşı yapay zekâ simülasyonuyla yeniden ölç. Simülasyon her turda hamle hakkı bitene ya da yapay zekâ turu bitirene kadar oynatmalı.
- Tüm sayılar src/config.js içinde; kodda sihirli sayı yok. Açık sorunlar NOTLAR.md içinde.

## Görsel temalar
- Temalar src/themes.js içinde: Kartopu (varsayılan; gündüz, kar kalesi tuğlaları, bereli kartopları, kartopu kare değeriyle büyür) ve Hediye Paketi (Noel teması: kurdeleli paketler, zencefilli kurabiye boş kareler, Noel topları, ışık zinciri).
- Seçilen tema CONFIG.colors ve CONFIG.playerNames içine yerinde kopyalanır, arayüz renkleri CSS değişkenleriyle (--bg, --panel, --accent...) gelir. Menüden seçilir, localStorage 'kartopu-tema' ile hatırlanır.
- Hamle animasyonları (src/movefx.js kurar, src/effects.js tutar, src/decor.js çizer): kare alma ve saldırıda komşu kendi karenden kavisli atış (Kartopu temasında kartopu, Hediye temasında dönen paket); kare top çarpınca renk değiştirir, çarpma halkası ve parçacık çıkar, ses çarpınca çalar. Saldırıda daha büyük atış, tahta sarsıntısı ve ezilen karın yavaşça çökmesi. Kar yuvarlamada top yerde yuvarlanıp büyür, kareler yavaşça alçalıp yükselir. Başlangıç seçiminde top gökten düşer. Süreler config.effects içinde; hareket azaltma tercihinde animasyon anında biter.
- Sahne (gökyüzü, ağaçlar, yağan kar) src/scenery.js, kare süsleri ve ışık zinciri src/decor.js içinde. Kar yağarken tahta sürekli çizilir; hareket azaltma tercihi varsa animasyon durur.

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
