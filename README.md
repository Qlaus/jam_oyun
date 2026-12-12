# Kartopu

Game jam teması "kartopu" için sıralı strateji oyunu: **kar toplayan büyür**.
8x8 izometrik tahtada kar toplayıp kare ele geçir; ne kadar çok karen olursa o kadar çok kar kazanırsın.

## Oynamak

```
python3 -m http.server 8000
```
Sonra tarayıcıda `localhost:8000`. (ES modülleri `file://` ile açılmaz.)

- Yapay zekâya karşı ya da aynı ekranda 2 kişi. İlk oyunda 3 adımlık rehber açılır.
- Yazı turayı kazanan ilk başlangıç karesini seçer; diğeri ona değmeyen, aynı satır ve sütunda olmayan bir kare seçer ve ilk turu o oynar. İlk seçen, ilk turunda 1 fazladan hamle ve 5 kar bonus alır.
- Her tur 2 kar + her 5 kare için 1 kar gelir; harcanmayan kar birikir.
- Her tur 2 hamle; hamleler bitince sıra kendiliğinden geçer, erken bitirmek için "Turu bitir". Komşu boş kare: değer + 1 kar. Rakip karesi: değer + 10 kar.
- Kuşatma: bir kareye birden çok yandan komşuysan her ek komşu fiyatı 1 düşürür.
- Ezilen kar: saldırıyla alınan karenin değeri 2 düşer; kare iki tur aynı kişide kalırsa her tur 1 geri birikir.
- 33 kareye ulaşan ya da rakibi silen kazanır.
- Satranç saati: herkesin 3 dakikası var; süresi biten kaybeder.

Tüm sayılar `src/config.js` içinde. Donmuş sınır kuralı için `frozenFrontier: true`. Düz görünüm için `renderMode: 'flat'` ya da konsolda `__debug.toggleView()`.
