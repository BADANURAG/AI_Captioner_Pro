import { CaptionLine, SiteSettings } from "../types";

const TYPO_STORAGE_KEY = "captik_learned_typos";
const WORDBANK_STORAGE_KEY = "captik_custom_wordbank";
const SETTINGS_STORAGE_KEY = "captik_site_settings";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  autoCorrectEnabled: true,
  autoSaveIntervalSec: 5,
  defaultAspectRatio: "9:16",
};

export function getSiteSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function saveSiteSettings(settings: Partial<SiteSettings>): void {
  const current = getSiteSettings();
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...current, ...settings }));
}

/**
 * Saves a manual user typo correction privately.
 */
export function recordManualWordCorrection(originalWord: string, correctedWord: string): void {
  if (!originalWord || !correctedWord) return;
  const cleanOrig = originalWord.trim().toLowerCase();
  const cleanCorr = correctedWord.trim();
  if (cleanOrig === cleanCorr.toLowerCase()) return;

  try {
    const raw = localStorage.getItem(TYPO_STORAGE_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[cleanOrig] = cleanCorr;
    localStorage.setItem(TYPO_STORAGE_KEY, JSON.stringify(map));
    } catch (error) {
      console.error("Unable to save caption dictionary", error);
    }
}

export function getLearnedTypoCount(): number {
  try {
    const raw = localStorage.getItem(TYPO_STORAGE_KEY);
    return raw ? Object.keys(JSON.parse(raw)).length : 0;
  } catch {
    return 0;
  }
}

export function clearLearnedTypoMemory(): void {
  localStorage.removeItem(TYPO_STORAGE_KEY);
}

/**
 * Automatically applies learned typo corrections to newly transcribed lines.
 */
export function applyLearnedCorrectionsToLines(lines: CaptionLine[]): CaptionLine[] {
  const settings = getSiteSettings();
  if (!settings.autoCorrectEnabled) return lines;

  try {
    const typoRaw = localStorage.getItem(TYPO_STORAGE_KEY);
    if (!typoRaw) return lines;
    const typoMap: Record<string, string> = JSON.parse(typoRaw);

    return lines.map((line) => ({
      ...line,
      words: line.words.map((w) => {
        const textKey = (w.word || w.text || "").trim().toLowerCase();
        if (typoMap[textKey]) {
          return {
            ...w,
            word: typoMap[textKey],
            text: typoMap[textKey],
          };
        }
        return w;
      }),
    }));
  } catch {
    return lines;
  }
}

/**
 * Custom Emphasis Word Bank Management
 */
export function getCustomWordBank(): string[] {
  try {
    const raw = localStorage.getItem(WORDBANK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : ["Utility Warehouse", "Solana", "FrameGo", "SaaS", "NextJS"];
  } catch {
    return ["Utility Warehouse", "Solana", "FrameGo", "SaaS", "NextJS"];
  }
}

export function saveCustomWordBank(words: string[]): void {
  localStorage.setItem(WORDBANK_STORAGE_KEY, JSON.stringify(words));
}