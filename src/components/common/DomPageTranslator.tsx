"use client";

import { useEffect, useRef } from "react";
import type { AppLanguageCode } from "@/constants/languages.constants";
import { BUILTIN_DOM_PHRASES } from "@/lib/i18n/domPhrases";

interface DomPageTranslatorProps {
  language: AppLanguageCode;
}

const CACHE_KEY_PREFIX = "wegrow_dom_tx_v3_";

function isCorruptMojibake(val: string): boolean {
  return /à[¤-µ]|Ã[\x80-\xBF]|\uFFFD/.test(val);
}
const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
  "PATH",
  "CODE",
  "PRE",
  "TEXTAREA",
]);

function shouldTranslateString(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return false;
  // Must contain at least two consecutive English/Latin letters
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  // Skip emails, URLs, phone-only or pure numbers/dates
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  if (/^(https?:\/\/|www\.)\S+$/i.test(trimmed)) return false;
  if (/^[\d\s+\-.,:%/()₹$€]+$/.test(trimmed)) return false;
  // Preserve short acronym/initials avatars like "AS", "HR", "IT", "B.E."
  if (/^[A-Z]{1,3}$/.test(trimmed)) return false;
  return true;
}

function isInsideSkippedElement(node: Node | null): boolean {
  let el: HTMLElement | null =
    node instanceof HTMLElement ? node : node?.parentElement || null;
  while (el) {
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (
      el.hasAttribute("data-no-translate") ||
      el.classList.contains("notranslate") ||
      el.isContentEditable
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function loadLocalCache(lang: AppLanguageCode): Record<string, string> {
  const builtin = BUILTIN_DOM_PHRASES[lang] || {};
  if (typeof window === "undefined" || lang === "en") return { ...builtin };
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${lang}`);
    if (!raw) return { ...builtin };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...builtin };
    const cleanCached: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "string" && !isCorruptMojibake(v)) {
        cleanCached[k] = v;
      }
    }
    return { ...cleanCached, ...builtin };
  } catch {
    return { ...builtin };
  }
}

function saveLocalCache(lang: AppLanguageCode, cache: Record<string, string>) {
  if (typeof window === "undefined" || lang === "en") return;
  try {
    const entries = Object.entries(cache);
    const trimmed =
      entries.length > 1500 ? Object.fromEntries(entries.slice(-1500)) : cache;
    localStorage.setItem(`${CACHE_KEY_PREFIX}${lang}`, JSON.stringify(trimmed));
  } catch {}
}

export function DomPageTranslator({ language }: DomPageTranslatorProps) {
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const appliedTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalPlaceholderMapRef = useRef<WeakMap<HTMLElement, string>>(new WeakMap());
  const trackedNodesRef = useRef<Set<Text>>(new Set());
  const trackedAttrsRef = useRef<Set<HTMLElement>>(new Set());
  const cacheRef = useRef<Record<string, string>>({});
  const activeLangRef = useRef<AppLanguageCode>(language);
  const isApplyingRef = useRef(false);
  const inflightSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    activeLangRef.current = language;
    const origTextMap = originalTextMapRef.current;
    const appliedTextMap = appliedTextMapRef.current;
    const origPlaceholderMap = originalPlaceholderMapRef.current;

    const restoreEnglish = () => {
      isApplyingRef.current = true;
      try {
        trackedNodesRef.current.forEach((node) => {
          if (!node.isConnected) {
            trackedNodesRef.current.delete(node);
            return;
          }
          const orig = origTextMap.get(node);
          if (orig !== undefined && node.nodeValue !== orig) {
            node.nodeValue = orig;
          }
          appliedTextMap.delete(node);
        });

        trackedAttrsRef.current.forEach((el) => {
          if (!el.isConnected) {
            trackedAttrsRef.current.delete(el);
            return;
          }
          const origPh = origPlaceholderMap.get(el);
          if (origPh !== undefined && el.getAttribute("placeholder") !== origPh) {
            el.setAttribute("placeholder", origPh);
          }
        });
      } finally {
        isApplyingRef.current = false;
      }
    };

    if (language === "en") {
      restoreEnglish();
      return;
    }

    cacheRef.current = loadLocalCache(language);
    inflightSetRef.current.clear();

    const applyTranslationToNode = (node: Text, targetLang: AppLanguageCode): string | null => {
      let orig = origTextMap.get(node);
      if (orig === undefined) {
        const current = node.nodeValue || "";
        if (!shouldTranslateString(current)) return null;
        orig = current;
        origTextMap.set(node, orig);
        trackedNodesRef.current.add(node);
      }

      const trimmedOrig = orig.replace(/\s+/g, " ").trim();
      if (!shouldTranslateString(trimmedOrig)) return null;

      const cached = cacheRef.current[trimmedOrig];
      if (cached) {
        const leadingSpace = orig.match(/^\s*/)?.[0] || "";
        const trailingSpace = orig.match(/\s*$/)?.[0] || "";
        const nextVal = `${leadingSpace}${cached}${trailingSpace}`;
        if (node.nodeValue !== nextVal && activeLangRef.current === targetLang) {
          node.nodeValue = nextVal;
          appliedTextMap.set(node, nextVal);
        }
        return null;
      }
      return trimmedOrig;
    };

    const applyTranslationToPlaceholder = (
      el: HTMLElement,
      targetLang: AppLanguageCode
    ): string | null => {
      let orig = origPlaceholderMap.get(el);
      if (orig === undefined) {
        const current = el.getAttribute("placeholder") || "";
        if (!shouldTranslateString(current)) return null;
        orig = current;
        origPlaceholderMap.set(el, orig);
        trackedAttrsRef.current.add(el);
      }

      const trimmedOrig = orig.replace(/\s+/g, " ").trim();
      if (!shouldTranslateString(trimmedOrig)) return null;

      const cached = cacheRef.current[trimmedOrig];
      if (cached) {
        if (el.getAttribute("placeholder") !== cached && activeLangRef.current === targetLang) {
          el.setAttribute("placeholder", cached);
        }
        return null;
      }
      return trimmedOrig;
    };

    let scanTimer: ReturnType<typeof setTimeout> | null = null;

    const scanAndTranslate = async () => {
      if (activeLangRef.current !== language || !document.body) return;

      const missingStrings = new Set<string>();
      isApplyingRef.current = true;

      try {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => {
            if (isInsideSkippedElement(n)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          },
        });

        let currentNode: Node | null;
        while ((currentNode = walker.nextNode())) {
          const textNode = currentNode as Text;
          const missing = applyTranslationToNode(textNode, language);
          if (missing && !inflightSetRef.current.has(missing)) {
            missingStrings.add(missing);
          }
        }

        const placeholderEls = document.body.querySelectorAll<HTMLElement>(
          "input[placeholder], textarea[placeholder]"
        );
        placeholderEls.forEach((el) => {
          if (isInsideSkippedElement(el)) return;
          const missing = applyTranslationToPlaceholder(el, language);
          if (missing && !inflightSetRef.current.has(missing)) {
            missingStrings.add(missing);
          }
        });
      } finally {
        isApplyingRef.current = false;
      }

      if (missingStrings.size === 0) return;

      const batchList = Array.from(missingStrings).slice(0, 60);
      batchList.forEach((s) => inflightSetRef.current.add(s));

      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetLang: language, texts: batchList }),
        });

        if (!res.ok) return;
        const json = await res.json();
        const translations: Record<string, string> = json?.translations || {};

        if (activeLangRef.current !== language) return;

        let added = false;
        for (const [origText, txText] of Object.entries(translations)) {
          if (typeof txText === "string" && txText.trim() && !isCorruptMojibake(txText)) {
            cacheRef.current[origText] = txText.trim();
            added = true;
          }
        }
        if (added) {
          saveLocalCache(language, cacheRef.current);
          // Re-apply cached translations right away
          isApplyingRef.current = true;
          try {
            trackedNodesRef.current.forEach((node) => {
              if (!node.isConnected) {
                trackedNodesRef.current.delete(node);
                return;
              }
              applyTranslationToNode(node, language);
            });
            trackedAttrsRef.current.forEach((el) => {
              if (!el.isConnected) {
                trackedAttrsRef.current.delete(el);
                return;
              }
              applyTranslationToPlaceholder(el, language);
            });
          } finally {
            isApplyingRef.current = false;
          }
        }
      } catch {
        // Silently ignore transient network translation errors
      } finally {
        batchList.forEach((s) => inflightSetRef.current.delete(s));
      }

      // If more than 60 strings remained on page, schedule follow-up batch
      if (missingStrings.size > 60 && activeLangRef.current === language) {
        scanTimer = setTimeout(() => {
          void scanAndTranslate();
        }, 120);
      }
    };

    const scheduleScan = (delay = 90) => {
      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(() => {
        void scanAndTranslate();
      }, delay);
    };

    // Initial scan on language change
    scheduleScan(30);

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current || activeLangRef.current !== language) return;

      let hasRelevantChange = false;
      for (const m of mutations) {
        if (m.type === "characterData" && m.target instanceof Text) {
          if (!isInsideSkippedElement(m.target)) {
            const val = m.target.nodeValue || "";
            if (val !== appliedTextMap.get(m.target)) {
              if (shouldTranslateString(val)) {
                origTextMap.set(m.target, val);
                trackedNodesRef.current.add(m.target);
                appliedTextMap.delete(m.target);
              } else {
                origTextMap.delete(m.target);
                trackedNodesRef.current.delete(m.target);
                appliedTextMap.delete(m.target);
              }
            }
            hasRelevantChange = true;
          }
        } else if (m.type === "childList" && m.addedNodes.length > 0) {
          hasRelevantChange = true;
        }
        if (hasRelevantChange) break;
      }

      if (hasRelevantChange) {
        scheduleScan(120);
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      observer.disconnect();
      if (scanTimer) clearTimeout(scanTimer);
    };
  }, [language]);

  return null;
}
