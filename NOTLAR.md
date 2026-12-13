# Sonra bakılacak kural sorunları

## 1. Saldırı değer + 5, gelir 0,4: oyun kilitleniyor
Yapay zekâ vs yapay zekâ, 300 oyun (aralık 2026):

| Ayar | Biten | Medyan tur | İlk hamle kazanır | Saldırı | Yuvarlama |
|---|---|---|---|---|---|
| gelir 0,4 + saldırı 7 (önceki) | %100 | 26 | %43 | %32 | %15 |
| **gelir 0,4 + saldırı 5 (şu an)** | **%62** | 34 | %44 | **%84** | %3 |
| gelir 0,3 + saldırı 5 (150 oyun) | %100 | 28 | %43 | %30 | %21 |
| gelir 0,4 + saldırı 5 + ezilme 3 | %59 | 34 | %35 | %86 | %3 |
| gelir 0,3 + saldırı 5 + ezilme 3 | %97 | 27 | %51 | %40 | %16 |
| gelir 0,4 + saldırı 5 + kuşatma indirimi 0 | %95 | 31 | %40 | %60 | %13 |

- Sorun: kar birikiyor (ortalama 96), saldırı ucuz; iki taraf her tur birbirinin karesini geri alıyor (aynı kare oyunda ortalama 46 kez el değiştiriyor). Taze kar kalkanı bir tur durduruyor ama yetmiyor.
- "Sadece saldırı" tarzına karşı 200 oyunun 91'i bitmiyor.
- En iyi aday: gelir katsayısı 0,3 (saldırı + 5 kalır). Kar yuvarla da yeniden işe yarıyor (%21).

## 2. Kar yuvarla ekonomiye çok bağlı
- Gelir 0,2'de yuvarlayan yapay zekâ %57 kazanıyordu; 0,4 + saldırı 7'de başa baş (75/75); 0,4 + saldırı 5'te hamlelerin %3'ü.
- Saldırı pahalıysa sınırı tahkim etmeye gerek kalmıyor, ucuzsa kar her yere yetiyor. Ayarı seçince yuvarlamanın değerini yeniden ölç.

## 3. Alternatif: tur başına 3 hamle
- Saldırı + 4, gelir 0,4, 3 hamle: %100 biter, medyan 22 tur, saldırı %33, yuvarlama %29, ilk hamle %44 (kaba deneme). İkinci oynayanın bonusu yeniden ayarlanmalı.

## 4. Değer modeli (dal claude/deger-modeli)
- Kar parası yok; kare alırken hedefin değeri kaynaktan ödenir, kalan yeni kareye geçer; kareler asıl değerine kadar dolar.
- 300 oyun: %100 biter, medyan 43 tur (uzun), ilk hamle %45, saldırı %36, yuvarlama %34.
- İkinci oynayan bonusu: +2 kar ve +1 hamle ile ilk hamle %33; bonus yokken %45-50.
- startValue 5 ile oyunların %82'si biter (başlangıçta hamle yok, pas %53); 6-8 arası fark yok.
- Kalkansız %88 biter. Kuşatma indirimi 0 iken 51 tur.
- Açık soru: oyun uzun (43 tur). Saat 3 dk iken insana hamle başına ~2 sn düşüyor; saati uzatmak ya da dolumu hızlandırmak (her tur +2) denenebilir.
