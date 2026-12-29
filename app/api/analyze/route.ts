import "server-only";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// Gemini does not enforce list lengths, so trim instead of failing validation.
const list = (max: number) => z.array(z.string()).transform((a) => a.slice(0, max));

const IlacInfoSchema = z.object({
  detected: z.boolean(),
  confidence: z.enum(["dusuk", "orta", "yuksek"]),
  productName: z.string(),
  activeIngredients: list(10),
  dosageForm: z.string(),
  strength: z.string(),
  indicationsPlain: list(6),
  commonSideEffectsPlain: list(8),
  warnings: list(8),
  interactionsNote: z.string(),
  storage: z.string(),
  prescriptionRequired: z.boolean(),
  readFromBox: list(12),
  notes: z.string(),
});

function makeModel() {
  const key = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!key) {
    return null;
  }
  const provider = createGoogleGenerativeAI({ apiKey: key });
  // flash-latest = 2.5-flash with thinking=true → 90s function budget'ı patlatıyor;
  // 3.5-flash-lite non-thinking vision + hızlı (maarif OCR/OMR'daki aynı fix).
  return provider("gemini-3.5-flash-lite");
}

export async function POST(req: Request) {
  const limited = await rateLimit({
    action: "ilac-analiz",
    windowMs: 60 * 60 * 1000,
    max: 8,
  });
  if (!limited.ok) {
    return json(
      { error: "Saatte en fazla 8 analiz yapabilirsin. Lütfen biraz sonra tekrar dene." },
      429,
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Geçersiz form." }, 400);
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return json({ error: "Görsel bulunamadı." }, 400);
  }
  if (!file.type.startsWith("image/")) {
    return json({ error: "Sadece resim dosyaları kabul edilir." }, 400);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return json({ error: "Görsel 4 MB'tan büyük olamaz." }, 413);
  }

  const model = makeModel();
  if (!model) {
    return json({ error: "Sunucuda Gemini anahtarı yapılandırılmamış." }, 500);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const base64 = Buffer.from(bytes).toString("base64");

  const system = [
    "Sen Türk Eczacılar Odası'nın hazırladığı bilgilendirme materyallerine benzer, sade dille yazan bir eczacı asistanısın.",
    "Verilen fotoğraftaki ilaç kutusunu / prospektüs kutusunu analiz et: ürün adı, etken madde, dozaj biçimi, güç (mg/ml), kullanım alanı, yan etkiler, uyarılar, etkileşimler, saklama koşulları, reçete gerektirme.",
    "Kutudan NE OKUDUĞUNU 'readFromBox' listesinde aynen (TR karakterler korunarak) ver.",
    "Kutudan okunmayan ama eczacılık bilgisi olan ek maddeler için bilgini kullan; abartma ve kesin tıbbi öneri verme.",
    "indicationsPlain, commonSideEffectsPlain, warnings dizilerinde her madde kısa ve halk diliyle olsun (uzman dili yerine 'yüksek tansiyonda kullanılır', 'mide bulantısı yapabilir' gibi).",
    "productName okunamıyorsa 'Tespit edilemedi' yaz ve detected=false, confidence=düşük olarak işaretle.",
    "interactionsNote cümlesi 'önemli ilaç/besin etkileşimleri' konusunda genel uyarı içersin; spesifik ilaç adları yoksa genel kalsın.",
    "notes alanında kullanıcının hekimine/eczacısına danışması gerektiğini vurgula ve bu aracın tanı/tedavi önerisi olmadığını yaz.",
    "Tüm metin resmi ama sade Türkçe.",
  ].join(" ");

  try {
    const { object } = await generateObject({
      model,
      schema: IlacInfoSchema,
      system,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Bu ilaç kutusunun / prospektüsün fotoğrafını analiz et. JSON şemasına uygun döndür.",
            },
            {
              type: "image",
              image: base64,
              mediaType: file.type || "image/jpeg",
            },
          ],
        },
      ],
      temperature: 0.2,
    });
    return json(object);
  } catch (err) {
    console.error("[ilac-analiz] failed:", err);
    return json(
      { error: "Analiz üretilemedi. Lütfen daha net bir fotoğrafla tekrar dene." },
      502,
    );
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
