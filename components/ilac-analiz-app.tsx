"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Pill,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { MAX_SOURCE_BYTES, prepareImage } from "@/lib/image";
import { cn } from "@/lib/utils";

type IlacInfo = {
  detected: boolean;
  confidence: "dusuk" | "orta" | "yuksek";
  productName: string;
  activeIngredients: string[];
  dosageForm: string;
  strength: string;
  indicationsPlain: string[];
  commonSideEffectsPlain: string[];
  warnings: string[];
  interactionsNote: string;
  storage: string;
  prescriptionRequired: boolean;
  readFromBox: string[];
  notes: string;
};

const CONFIDENCE_STYLE: Record<IlacInfo["confidence"], string> = {
  dusuk: "border-rose-400/40 bg-rose-400/10 text-rose-700 dark:text-rose-300",
  orta: "border-amber-400/40 bg-amber-400/10 text-amber-700 dark:text-amber-300",
  yuksek: "border-emerald-400/40 bg-emerald-400/10 text-emerald-700 dark:text-emerald-300",
};

const CONFIDENCE_LABEL: Record<IlacInfo["confidence"], string> = {
  dusuk: "Düşük",
  orta: "Orta",
  yuksek: "Yüksek",
};

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-navy/90 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand-teal dark:text-white";

const BTN_OUTLINE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white/70 px-4 py-2 text-sm font-medium text-slate-900 shadow-sm backdrop-blur transition hover:bg-slate-50 hover:shadow disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:bg-slate-900";

const CARD =
  "rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60";

const MUTED_TEXT = "text-slate-500 dark:text-slate-400";

export function IlacAnalizApp() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IlacInfo | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const f = input.files?.[0];
    // Reset so that picking the same file again still fires onChange.
    input.value = "";
    if (!f) return;
    if (f.type && !f.type.startsWith("image/")) {
      setError("Sadece resim dosyaları kabul edilir.");
      return;
    }
    if (f.size > MAX_SOURCE_BYTES) {
      setError("Fotoğraf 30 MB'tan büyük olamaz.");
      return;
    }
    setError(null);
    setResult(null);
    setPreparing(true);
    try {
      const prepared = await prepareImage(f);
      setFile(prepared);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(prepared));
    } catch {
      clearImage();
      setError("Bu fotoğraf açılamadı. Lütfen JPG veya PNG biçiminde bir fotoğraf seç.");
    } finally {
      setPreparing(false);
    }
  }

  function clearImage() {
    setFile(null);
    setResult(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  }

  async function run() {
    if (!file) {
      setError("Önce bir ilaç kutusu fotoğrafı yükle.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const r = await fetch("/api/analyze", { method: "POST", body: form });
      // Platform errors (timeout, payload too large) are not JSON.
      const data = await r.json().catch(() => null);
      if (!r.ok || !data) {
        setError(data?.error ?? "Sunucu yanıt veremedi. Lütfen biraz sonra tekrar dene.");
      } else setResult(data as IlacInfo);
    } catch {
      setError("Bağlantı hatası. İnternetini kontrol edip tekrar dene.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Input column */}
      <div className="space-y-4 lg:col-span-2 print:hidden">
        <div className={CARD}>
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Pill className="size-4 text-brand-teal" />
              İlaç kutusu fotoğrafı
            </h2>
          </div>
          <div className="space-y-4 p-5">
            {preview ? (
              <div className="relative">
                <img
                  src={preview}
                  alt="İlaç kutusu önizleme"
                  className="w-full rounded-lg border border-slate-300 object-contain dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  disabled={loading}
                  className="disabled:opacity-50 absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-900"
                  aria-label="Fotoğrafı kaldır"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <div
                className={cn(
                  "flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center",
                  "border-slate-300 dark:border-slate-700",
                )}
              >
                <Pill className="size-10 text-brand-teal" />
                <p className={cn("text-sm", MUTED_TEXT)}>
                  Fotoğraf yükle veya kameradan çek
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={loading || preparing}
                className={BTN_OUTLINE}
              >
                <Upload className="size-3.5" />
                Fotoğraf yükle
              </button>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                disabled={loading || preparing}
                className={BTN_OUTLINE}
              >
                <Camera className="size-3.5" />
                Kameradan çek
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileSelected}
              />
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={onFileSelected}
              />
            </div>

            <button
              type="button"
              onClick={run}
              disabled={loading || preparing || !file}
              className={BTN_PRIMARY}
            >
              {preparing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Fotoğraf hazırlanıyor…
                </>
              ) : loading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Analiz ediliyor…
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  İlacı tanı
                </>
              )}
            </button>

            <p className={cn("text-[11px]", MUTED_TEXT)}>
              Saatte 8 analiz · büyük fotoğraflar otomatik küçültülür. Google Gemini Vision kullanılır;
              fotoğraf saklanmaz.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
          <strong>KVKK &amp; Uyarı:</strong> Yüklediğin fotoğraf Google Gemini
          API&apos;sine geçici olarak gönderilir, sunucuda kaydedilmez. Sonuç
          bilgilendirme amaçlıdır; tanı veya tedavi önerisi değildir. İlaç
          kullanımı için hekiminize ya da eczacınıza danışın.
        </div>
      </div>

      {/* Output column */}
      <div className="space-y-4 lg:col-span-3 print:col-span-5">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-900 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {!result && !loading && !error ? (
          <div
            className={cn(
              CARD,
              "flex flex-col items-center gap-3 border-dashed py-14 text-center",
            )}
          >
            <Pill className="size-10 text-brand-teal" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Fotoğrafı yükle, analizi başlat
            </h3>
            <p className={cn("max-w-sm text-sm", MUTED_TEXT)}>
              Ürün adı, etken madde, dozaj, kullanım alanı, yan etki ve uyarılar
              bu sütunda belirir.
            </p>
          </div>
        ) : null}

        {loading ? (
          <div
            className={cn(
              CARD,
              "flex flex-col items-center gap-3 py-14 text-center",
            )}
          >
            <Loader2 className="size-10 animate-spin text-brand-teal" />
            <p className={cn("text-sm", MUTED_TEXT)}>
              Gemini Vision fotoğrafı okuyor… 10-20 saniye.
            </p>
          </div>
        ) : null}

        {result ? (
          <>
            <div className={cn(CARD, "px-5 py-5")}>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    CONFIDENCE_STYLE[result.confidence],
                  )}
                >
                  Güven: {CONFIDENCE_LABEL[result.confidence]}
                </span>
                {result.prescriptionRequired ? (
                  <span className="rounded-full border border-rose-400/40 bg-rose-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Reçeteli
                  </span>
                ) : (
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Reçetesiz
                  </span>
                )}
              </div>
              <h2 className="mt-2 flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                <Pill className="size-5 text-brand-teal" />
                {result.productName}
              </h2>
              {result.strength || result.dosageForm ? (
                <p className={cn("mt-1 text-sm", MUTED_TEXT)}>
                  {[result.strength, result.dosageForm].filter(Boolean).join(" · ")}
                </p>
              ) : null}
              {result.activeIngredients.length > 0 ? (
                <div className="mt-3">
                  <p className={cn("mb-1.5 text-[11px] font-semibold uppercase tracking-wider", MUTED_TEXT)}>
                    Etken madde(ler)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.activeIngredients.map((a, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-brand-teal/40 bg-brand-teal/10 px-2.5 py-1 text-xs font-medium text-brand-teal"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={BTN_OUTLINE}
                >
                  <FileText className="size-3.5" />
                  Yazdır / PDF
                </button>
              </div>
            </div>

            <Section title="Kullanım Alanları" icon={<CheckCircle2 className="size-4 text-brand-teal" />}>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                {result.indicationsPlain.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Section>

            {result.commonSideEffectsPlain.length > 0 ? (
              <Section
                title="Olası Yan Etkiler"
                icon={<AlertCircle className="size-4 text-amber-500" />}
              >
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {result.commonSideEffectsPlain.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {result.warnings.length > 0 ? (
              <Section
                title="Uyarılar"
                icon={<ShieldAlert className="size-4 text-rose-500" />}
              >
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                  {result.warnings.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {result.interactionsNote ? (
              <Section title="Etkileşimler">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.interactionsNote}
                </p>
              </Section>
            ) : null}

            {result.storage ? (
              <Section title="Saklama">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {result.storage}
                </p>
              </Section>
            ) : null}

            {result.readFromBox.length > 0 ? (
              <Section title="Kutudan okunan satırlar">
                <ul className="list-disc space-y-1 pl-5 text-xs italic text-slate-500 dark:text-slate-400">
                  {result.readFromBox.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </Section>
            ) : null}

            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
              <strong>Hekim/eczacı notu:</strong> {result.notes}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={cn(CARD, "px-5 py-5")}>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}
