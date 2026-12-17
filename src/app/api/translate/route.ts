import { NextRequest, NextResponse } from "next/server";

const ALLOWED_TARGET_LANGS = new Set(["ta", "ml", "kn", "te", "hi"]);

// Server-side in-memory cache shared across requests within the runtime instance
const translationCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 10000;

function setCachedTranslation(key: string, value: string) {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

function hasMojibake(text: string): boolean {
  // Detects Latin-1 mis-decoded UTF-8 sequences for Devanagari/Tamil/Telugu/Kannada/Malayalam (0xE0 0xA4..0xB5 -> à¤..àµ)
  return /à[¤-µ]|Ã[\x80-\xBF]|\uFFFD/.test(text);
}

function repairMojibake(text: string): string | null {
  if (!hasMojibake(text)) return text;
  try {
    const repaired = Buffer.from(text, "latin1").toString("utf8").trim();
    if (repaired && !hasMojibake(repaired)) {
      return repaired;
    }
  } catch {}
  return null;
}

async function fetchMyMemoryTranslate(text: string, targetLang: string): Promise<string | null> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=en|${encodeURIComponent(targetLang)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        Accept: "application/json; charset=utf-8",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rawText = new TextDecoder("utf-8").decode(await res.arrayBuffer());
    const data = JSON.parse(rawText);
    const translated = data?.responseData?.translatedText;
    if (typeof translated === "string" && translated.trim()) {
      const cleaned = translated.trim();
      if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(cleaned)) {
        return null;
      }
      if (!hasMojibake(cleaned)) return cleaned;

      // Try clean match from matches[] first, else repair lossless Latin-1 bytes
      if (Array.isArray(data?.matches)) {
        for (const m of data.matches) {
          if (typeof m?.translation === "string" && m.translation.trim() && !hasMojibake(m.translation)) {
            return m.translation.trim();
          }
        }
      }
      const repaired = repairMojibake(cleaned);
      if (repaired) return repaired;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGoogleTranslate(text: string, targetLang: string): Promise<string | null> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rawText = new TextDecoder("utf-8").decode(await res.arrayBuffer());
    const data = JSON.parse(rawText);
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

    let combined = "";
    for (const seg of data[0]) {
      if (Array.isArray(seg) && typeof seg[0] === "string") {
        combined += seg[0];
      }
    }
    const cleaned = combined.trim();
    if (!cleaned || hasMojibake(cleaned)) return null;
    return cleaned;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function translateSingle(text: string, targetLang: string): Promise<string> {
  if (text.length <= 420) {
    const fromMyMemory = await fetchMyMemoryTranslate(text, targetLang);
    if (fromMyMemory) return fromMyMemory;

    const fromGoogle = await fetchGoogleTranslate(text, targetLang);
    if (fromGoogle) return fromGoogle;
    return text;
  }

  // Split long paragraphs by sentence boundaries so MyMemory's 500-byte limit is respected
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const chunks: string[] = [];
  let buf = "";
  for (const s of sentences) {
    if (buf.length + s.length > 400) {
      if (buf.trim()) chunks.push(buf.trim());
      buf = s;
    } else {
      buf += s;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());

  const translatedChunks = await Promise.all(
    chunks.map(async (chunk) => {
      const mm = await fetchMyMemoryTranslate(chunk, targetLang);
      if (mm) return mm;
      const gg = await fetchGoogleTranslate(chunk, targetLang);
      return gg || chunk;
    })
  );
  return translatedChunks.join(" ");
}

async function mapWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const targetLang =
      typeof body?.targetLang === "string" ? body.targetLang.trim().toLowerCase() : "";
    const rawTexts = Array.isArray(body?.texts) ? body.texts : [];

    if (!ALLOWED_TARGET_LANGS.has(targetLang)) {
      return NextResponse.json(
        { success: false, message: "Unsupported target language" },
        { status: 400 }
      );
    }

    const uniqueTexts: string[] = [];
    const seen = new Set<string>();
    for (const item of rawTexts) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 1500 || seen.has(trimmed)) continue;
      seen.add(trimmed);
      uniqueTexts.push(trimmed);
      if (uniqueTexts.length >= 60) break;
    }

    const translations: Record<string, string> = {};
    const missing: string[] = [];

    for (const text of uniqueTexts) {
      const cacheKey = `${targetLang}::${text}`;
      const cached = translationCache.get(cacheKey);
      if (cached) {
        translations[text] = cached;
      } else {
        missing.push(text);
      }
    }

    if (missing.length > 0) {
      await mapWithConcurrency(missing, 8, async (orig) => {
        const tx = await translateSingle(orig, targetLang);
        translations[orig] = tx;
        if (tx !== orig) {
          setCachedTranslation(`${targetLang}::${orig}`, tx);
        }
      });
    }

    return NextResponse.json({ success: true, translations });
  } catch {
    return NextResponse.json(
      { success: false, translations: {} },
      { status: 500 }
    );
  }
}
