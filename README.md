# AI İlaç Analiz Asistanı — nejdettut.com

İlaç kutusu fotoğrafı → Gemini Vision ile tanı → sade bilgi özeti.

- **Model:** Google Gemini `gemini-3.5-flash-lite` (vision + generateObject)
- **Çıktı:** Ürün adı, etken madde, dozaj biçimi, güç, kullanım alanları,
  yan etkiler, uyarılar, etkileşimler, saklama, reçete durumu, kutudan
  okunan satırlar, hekim/eczacı notu
- **Güven seviyesi:** düşük/orta/yüksek
- **Rate limit:** 8 analiz/saat/IP
- **Fotoğraf boyutu:** büyük fotoğraflar tarayıcıda küçültülür (Vercel 4,5 MB sınırı)
- **KVKK:** fotoğraf sunucuda saklanmaz, Gemini API'sine geçici olarak gönderilir

**Önemli:** Bilgilendirme amaçlıdır; tanı veya tedavi önerisi değildir.
İlaç kullanımı için hekim/eczacı danışması gerekir.

## Geliştirme

```bash
npm install
cp .env.example .env.local   # GEMINI_API_KEY ekleyin
npm run dev
```
