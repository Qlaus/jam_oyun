# Kartopu

Game jam teması "kartopu" için sıralı strateji oyunu: **kar toplayan büyür**.
8x8 izometrik tahtada kar toplayıp kare ele geçir, kartopu yuvarla, kardan adam dik ve rakibin kaleye giden yolunu kes.

## Oynamak

```
python3 -m http.server 8000
```
Sonra tarayıcıda `localhost:8000`. (ES modülleri `file://` ile açılmaz.)

- Yapay zekâya karşı (Kolay / Normal) ya da aynı ekranda 2 kişi. İlk oyunda adım adım rehber açılır.
- Tur başında kalene bağlı karelerin değeri kadar kar gelir; harcanmayan kar %20 faizle büyür.
- Komşu boş kare: değer + 1. Rakip karesi: değer + 3 (kardan adam ve kale pahalılaştırır).
- Kartopu: kendi karenden düz hatta yuvarlanır, yolundaki tüm boş kareleri tek hamlede alır.
- 33 kare, rakibi silmek ya da 30 tur sonunda en çok kare kazanır.

Tüm sayılar `src/config.js` içinde. Düz görünüm için `renderMode: 'flat'` ya da konsolda `__debug.toggleView()`.
