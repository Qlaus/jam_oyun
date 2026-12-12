# Kartopu

Game jam teması "kartopu" için sıralı strateji oyunu: **kar toplayan büyür**.
8x8 izometrik tahtada kar toplayıp kare ele geçir; ne kadar çok karen olursa o kadar çok kar kazanırsın.

## Oynamak

```
python3 -m http.server 8000
```
Sonra tarayıcıda `localhost:8000`. (ES modülleri `file://` ile açılmaz.)

- Yapay zekâya karşı ya da aynı ekranda 2 kişi.
- Tur başında sahip olduğun karelerin değeri kadar kar gelir.
- Komşu boş kare: değer + 1 kar. Rakip karesi: değer + 3 kar.
- 33 kare, rakibi silmek ya da 30 tur sonunda en çok kare kazanır.

Tüm sayılar `src/config.js` içinde. Düz görünüm için `renderMode: 'flat'` ya da konsolda `__debug.toggleView()`.
