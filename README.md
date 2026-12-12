# Kartopu

Game jam teması "kartopu" için sıralı strateji oyunu: **kar toplayan büyür**.
8x8 izometrik tahtada kar toplayıp kare ele geçir; ne kadar çok karen olursa o kadar çok kar kazanırsın.

## Oynamak

```
python3 -m http.server 8000
```
Sonra tarayıcıda `localhost:8000`. (ES modülleri `file://` ile açılmaz.)

- Yapay zekâya karşı ya da aynı ekranda 2 kişi. İlk oyunda 3 adımlık rehber açılır.
- Yazı turayı kazanan ilk başlangıç karesini seçer; diğeri ona değmeyen, aynı satır ve sütunda olmayan bir kare seçer ve ilk hamleyi o yapar.
- Sıra başında 2 kar + karelerinin değer toplamının yarısı kadar kar gelir; harcanmayan kar birikir.
- Satranç gibi her sırada tek hamle; hamleden sonra sıra kendiliğinden geçer. Biriktirmek için "Pas geç". Komşu boş kare: değer + 1 kar. Rakip karesi: değer + 3 kar.
- Kuşatma: bir kareye birden çok yandan komşuysan her ek komşu fiyatı 1 düşürür.
- Ezilen kar: saldırıyla alınan karenin değeri 2 düşer, böylece aynı kare sonsuza kadar el değiştirmez.
- Buz tutar: saldırıyla 3 kez el değiştiren kare buzlanır, artık saldırılamaz.
- 33 kareye ulaşan ya da rakibi silen kazanır. İki tarafın da alacak karesi kalmazsa çok karesi olan kazanır (eşitse toplam değer).
- Satranç saati: herkesin 3 dakikası var; süresi biten kaybeder.

Tüm sayılar `src/config.js` içinde. Donmuş sınır kuralı için `frozenFrontier: true`. Düz görünüm için `renderMode: 'flat'` ya da konsolda `__debug.toggleView()`.
