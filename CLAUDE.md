# Kartopu: strateji oyunu

Game jam teması "kartopu". 8x8 ızgarada iki taraf kar toplayıp kare ele geçiriyor. Web tabanlı, düz HTML + CSS + JavaScript, derleme yok.

## Oyun kuralları
- Tahta 8x8, her karenin kar değeri 1-5, harita simetrik ve seed'li üretilir.
- Mavi sol üst, Turuncu sağ alt köşeden başlar; başlangıçta 1 kare ve 3 kar. Turuncu ilk hamle avantajını dengelemek için +1 kar alır (config: secondPlayerBonus).
- Başlangıç köşesi oyuncunun kalesidir; kaleye saldırı +3 kar pahalıdır.
- Tur başında önce harcanmayan kara %20 faiz (turda en fazla 8), sonra gelir = kaleye kendi kareleri üzerinden bağlı karelerin değer toplamı. Bağlı olmayan kareler gelir getirmez (ikmal hattı).
- Boş komşu kareyi alma maliyeti = kare değeri + 1.
- Rakip komşu karesine saldırı maliyeti = kare değeri + 3 + kardan adam başına 2 (+ kale ise 3). Fethedilen kare o tur gelir getirmez.
- Kartopu yuvarlama: komşu olmayan bir kareye, kendi karesinden düz hatta ve sadece boş kareler üzerinden yuvarlanır; yoldaki tüm kareleri alır. Maliyet = 2 + yoldaki boş karelerin değerleri + hedef (boşsa değeri, rakipse saldırı maliyeti - yol uzunluğu, en az 1).
- Kardan adam: kendi karesine 2 kar, en fazla 2 tane; kare el değiştirince yok olur.
- Kazanma: 33+ kare, ya da rakibin karesi kalmaması, ya da 30. turdan sonra en çok kare (eşitlikte toplam değer).
- Yapay zekâ iki seviyeli: Kolay (açgözlü, rastgele) ve Normal (her hamleyi kopya durumda deneyip değerlendirir).
- Tüm sayılar src/config.js içinde; kodda sihirli sayı yok.

## Kod kuralları
- Framework, bundler ve npm bağımlılığı yok. ES modülleri kullan.
- src/rules.js, src/board.js, src/state.js ve src/ai.js DOM'a ve canvas'a asla dokunmaz.
- src/effects.js sadece geçici görsel efektleri tutar; oyun durumu değildir.
- src/render.js durumu sadece okur, değiştirmez.
- Durum JSON'a çevrilebilir düz bir nesnedir.
- Bir dosya 250 satırı geçmesin. Yorumlar Türkçe, değişken ve fonksiyon adları İngilizce.
- Tüm yolları göreli yaz (./src/...), mutlak yol (/src/...) kullanma.
- Çalıştırma: python3 -m http.server 8000 ve localhost:8000

## Çalışma şekli
- Her istekte önce ne yapacağını 3 maddede yaz, sonra kodu yaz.
- Her adım sonunda oyun çalışır durumda kalsın; yarım bırakılmış özellik bırakma.
- Mantık için tarayıcı konsolundan çağrılabilen window.__debug nesnesi ekle (durumu yazdır, tahtayı sıfırla, kar ver).
- İstenmeyen özellik ekleme. Belirsizse önce sor.
