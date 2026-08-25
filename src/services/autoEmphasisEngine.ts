import { CaptionLine, WordItem } from "../types";
import { getCustomWordBank } from "./dictionaryStore";

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "nor", "so", "yet", "at", "by", "for",
  "from", "in", "into", "of", "off", "on", "onto", "out", "over", "to", "up",
  "with", "as", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "do", "does", "did", "can", "could", "shall", "should",
  "will", "would", "may", "might", "must", "that", "which", "who", "whom",
  "this", "these", "those", "it", "its", "they", "them", "their", "theirs",
  "he", "him", "his", "she", "her", "hers", "you", "your", "yours", "i",
  "me", "my", "mine", "we", "us", "our", "ours", "just", "very", "really",
  "like", "also", "then", "than", "now", "here", "there", "some", "any",
  "all", "both", "each", "few", "more", "most", "other", "such", "only",
  "own", "same", "too", "quite", "about", "well", "um", "uh", "ah", "oh"
]);

const POWER_WORDS = new Set([
  "secret", "money", "growth", "danger", "best", "worst", "huge", "stop",
  "win", "fail", "build", "love", "hate", "save", "free", "never", "always",
  "crazy", "insane", "rich", "poor", "business", "strategy", "results",
  "scale", "viral", "power", "fast", "easy", "hard", "dead", "alive",
  "million", "billion", "dollar", "profit", "success", "mistake", "trap",
  "hack", "trick", "truth", "lie", "future", "proof", "warning", "process",
  "utility", "framework", "launch", "system", "method", "revenue", "target"
]);

const NUMERIC_METRIC_REGEX = /^[$€£¥₹]?\d+([.,]\d+)?(%|x|k|m|b|s|th|st|nd|rd)?$/i;

function calculateWordScore(wordRaw: string, wordIndex: number, totalWords: number, customBank: Set<string>): number {
  if (!wordRaw) return -1000;

  const cleanWord = wordRaw.replace(/[^\w\s$%€£¥₹]/gi, "").trim();
  const lower = cleanWord.toLowerCase();

  if (!cleanWord || cleanWord.length === 0) return -1000;

  // 1. Check Custom Word Bank (+60 pts top priority)
  if (customBank.has(lower) || customBank.has(cleanWord)) {
    return 60;
  }

  // 2. Strict Stopword Filter (-100 pts)
  if (STOP_WORDS.has(lower)) {
    return -100;
  }

  let score = 10;

  // 3. Numbers, Metrics, Currency, Percentages (+45 pts)
  if (NUMERIC_METRIC_REGEX.test(cleanWord) || /\d/.test(cleanWord)) {
    score += 45;
  }

  // 4. Proper Nouns / Names / Brands (+50 pts)
  const isCapitalized = /^[A-Z][a-z]+/.test(cleanWord);
  if (isCapitalized) {
    score += wordIndex > 0 ? 50 : 20;
  }

  // 5. All-Caps Emphasis Words (+40 pts)
  if (cleanWord.length > 1 && cleanWord === cleanWord.toUpperCase() && !/\d/.test(cleanWord)) {
    score += 40;
  }

  // 6. Curated Power Lexicon (+35 pts)
  if (POWER_WORDS.has(lower)) {
    score += 35;
  }

  // 7. Word Complexity / Length Bonus
  if (cleanWord.length > 5) {
    score += (cleanWord.length - 5) * 2;
  }

  // 8. Position Preference
  if (wordIndex >= Math.floor(totalWords / 2)) {
    score += 5;
  }

  return score;
}

export function autoEmphasizeLine(words: WordItem[]): WordItem[] {
  if (!words || !Array.isArray(words) || words.length === 0) return [];

  const customBankList = getCustomWordBank();
  const customBankSet = new Set(customBankList.map((w) => w.trim().toLowerCase()));

  let bestIndex = -1;
  let highestScore = 15;

  words.forEach((word, idx) => {
    const rawText = word.word || word.text || "";
    const score = calculateWordScore(rawText, idx, words.length, customBankSet);
    if (score > highestScore) {
      highestScore = score;
      bestIndex = idx;
    }
  });

  return words.map((w, idx) => ({
    ...w,
    isEmphasized: idx === bestIndex,
  }));
}

export function autoEmphasizeAllLines(lines: CaptionLine[]): CaptionLine[] {
  if (!lines || !Array.isArray(lines)) return [];

  return lines.map((line) => ({
    ...line,
    words: autoEmphasizeLine(line.words || []),
  }));
}