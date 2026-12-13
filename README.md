# Kartopu

Game jam teması "kartopu" için sıralı strateji oyunu: **kar toplayan büyür**.
8x8 izometrik tahtada kar toplayıp kare ele geçir; ne kadar çok karen olursa o kadar çok kar kazanırsın.

## Oynamak

```
python3 -m http.server 8000
```
Sonra tarayıcıda `localhost:8000`. (ES modülleri `file://` ile açılmaz.)

- Yapay zekâya karşı ya da aynı ekranda 2 kişi. İlk oyunda kısa bir rehber açılır.
- Bu dal (değer modeli): kar parası yok, kar karelerin içinde durur.
- Yazı turayı kazanan ilk başlangıç karesini seçer; diğeri ona değmeyen, aynı satır ve sütunda olmayan bir kare seçer ve ilk turu o oynar. Başlangıç karesinde 6 kar olur.
- Kare al: kendi karenden komşu boş ya da rakip kareye. Hedefin değeri kadar kar ödenir, kaynakta 1 kalır, kalan kar yeni kareye geçer. İki yandan sardığın kare ucuzdur.
- Kar yuvarla: kendi karene, sonra komşu kendi karene tıkla; kar oraya taşınır (en fazla 8).
- Her tur 2 hamle; asıl değerinin altındaki karelerin her tur 1 dolar.
- Taze kar kalkanı: saldırıyla aldığın kareyi rakip bir sonraki turunda geri alamaz.
- 33 kareye ulaşan ya da rakibi silen kazanır. Satranç saati: herkesin 3 dakikası var.
- Menüden tema seçilir: Kartopu ya da Hediye Paketi (Noel).

Tüm sayılar `src/config.js` içinde. Düz görünüm için `renderMode: 'flat'` ya da konsolda `__debug.toggleView()`.
