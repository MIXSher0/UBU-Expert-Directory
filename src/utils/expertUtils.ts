import { Expert } from '../types/expert';

export const EXPERTS_API_URL =
  'https://script.google.com/macros/s/AKfycbxfovXVNh_CUVEOs5Zcv3p6VsUsUCTr9BFAhEvMxg44SSzidS4PkUhtC2aKz_OQcQ8mnA/exec';

export const THEME_STORAGE_KEY = 'ubu_mint_theme';

export const PAGE_SIZE_OPTIONS = [16, 32, 64] as const;
export const DEFAULT_PAGE_SIZE = 16;

export type ThemeMode = 'dark' | 'light' | 'auto';
export type TierFilter = 'all' | 'speaker' | 'academic';
export type SortMode = 'tier' | 'name_asc' | 'name_desc' | 'faculty_asc';
export type SpeakerTier = 0 | 1 | 2;

export const SPEAKER_RE =
  /วิทยากร|บรรยาย|อบรม|เสวนา|ผู้ทรงคุณวุฒิ|ที่ปรึกษา|speaker|keynote|workshop|training/i;

export const DIR_URL_RE =
  /person\.php\?group=|คณาจารย์|อาจารย์ประจำ|อาจารย์พิเศษ|_Staff|aboutus|human_executive|page=staff/i;

export interface MatchScoreResult {
  matched: boolean;
  rawScore: number;
  matchPercent: number;
}

export interface VocabularyTerm {
  term: string;
  normalized: string;
  source: 'expertise' | 'category' | 'faculty';
  count: number;
}

/**
 * Checks whether a field contains meaningful data (not empty or dash placeholder).
 */
export function hasText(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    trimmed !== '-' &&
    trimmed !== '—' &&
    trimmed !== '–' &&
    trimmed.toLowerCase() !== 'n/a'
  );
}

/**
 * Validates that a URL is a safe http/https URL and not a placeholder dash.
 */
export function isValidHttpUrl(url?: string | null): boolean {
  if (!hasText(url)) return false;
  try {
    const parsed = new URL(url!.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Classifies speaker profile depth:
 * 2 = explicitly has speaker/lecture/training experience
 * 1 = has academic works/publications
 * 0 = general directory record
 */
export function classifySpeakerTier(works?: string | null): SpeakerTier {
  if (!hasText(works)) return 0;
  return SPEAKER_RE.test(works!) ? 2 : 1;
}

/**
 * Splits a search query into unique normalized whitespace tokens.
 */
export function getSearchTokens(query: string): string[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const parts = normalized.split(/\s+/).filter(Boolean);
  return Array.from(new Set(parts));
}

/**
 * Smart Keyword Ranking:
 * - expertise: +40 per matched token (+20 exact full phrase bonus)
 * - works: +30 per matched token
 * - fullName: +25 per matched token
 * - department or category: +15 per matched token
 * - faculty / academicRank / education / id fallback: +10 per matched token
 */
export function scoreExpertMatch(
  expert: Expert,
  rawQuery: string,
  tokens: string[],
): MatchScoreResult {
  if (tokens.length === 0) {
    return { matched: true, rawScore: 0, matchPercent: 0 };
  }

  const normalizedQuery = rawQuery.trim().toLowerCase();
  const expertise = (expert.expertise || '').toLowerCase();
  const works = (expert.works || '').toLowerCase();
  const fullName = (expert.fullName || '').toLowerCase();
  const department = (expert.department || '').toLowerCase();
  const category = (expert.category || '').toLowerCase();
  const other = [expert.faculty, expert.academicRank, expert.education, expert.id]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let rawScore = 0;
  let matchedTokenCount = 0;

  for (const token of tokens) {
    let tokenMatched = false;

    if (expertise.includes(token)) {
      rawScore += 40;
      tokenMatched = true;
    }
    if (works.includes(token)) {
      rawScore += 30;
      tokenMatched = true;
    }
    if (fullName.includes(token)) {
      rawScore += 25;
      tokenMatched = true;
    }
    if (department.includes(token) || category.includes(token)) {
      rawScore += 15;
      tokenMatched = true;
    }
    if (!tokenMatched && other.includes(token)) {
      rawScore += 10;
      tokenMatched = true;
    }

    if (tokenMatched) {
      matchedTokenCount += 1;
    }
  }

  if (matchedTokenCount < tokens.length) {
    return { matched: false, rawScore: 0, matchPercent: 0 };
  }

  // Exact full-phrase bonus inside expertise
  if (normalizedQuery.length >= 2 && expertise.includes(normalizedQuery)) {
    rawScore += 20;
  }

  // Convert weighted rawScore to an intuitive 55%–100% Match Score
  const referenceMax = tokens.length * 95 + 20;
  const ratio = Math.min(1, rawScore / referenceMax);
  const matchPercent = Math.min(100, Math.max(55, Math.round(48 + Math.pow(ratio, 0.58) * 52)));

  return {
    matched: true,
    rawScore,
    matchPercent,
  };
}

/**
 * Extracts a clean vocabulary index from expertise, category, and faculty fields
 * for Did You Mean / Fuzzy Suggestions.
 */
export function buildSearchVocabulary(experts: Expert[]): VocabularyTerm[] {
  const termMap = new Map<string, VocabularyTerm>();

  const addTerm = (raw: string, source: VocabularyTerm['source']) => {
    const cleaned = raw
      .replace(/^[\s\-–—•·*0-9.)(:]+/, '')
      .replace(/[\s\-–—•·.,;:()]+$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length < 2 || cleaned.length > 48) return;
    const normalized = cleaned.toLowerCase();
    const existing = termMap.get(normalized);
    if (existing) {
      existing.count += 1;
      // Prefer category/expertise priority
      if (source === 'category' && existing.source !== 'category') {
        existing.source = 'category';
      }
    } else {
      termMap.set(normalized, {
        term: cleaned,
        normalized,
        source,
        count: 1,
      });
    }
  };

  for (const expert of experts) {
    if (hasText(expert.category)) {
      addTerm(expert.category, 'category');
    }
    if (hasText(expert.faculty)) {
      addTerm(expert.faculty, 'faculty');
    }
    if (hasText(expert.expertise)) {
      const pieces = expert.expertise.split(/[,;•|\n/]+|\s+และ\s+/);
      for (const piece of pieces) {
        addTerm(piece, 'expertise');
        // Also extract clean sub-tokens for multi-word English/Thai phrases
        const subWords = piece.trim().split(/\s+/);
        if (subWords.length > 1 && subWords.length <= 5) {
          for (const word of subWords) {
            if (word.length >= 3) {
              addTerm(word, 'expertise');
            }
          }
        }
      }
    }
  }

  return Array.from(termMap.values());
}

/**
 * Computes Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const aChar = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = aChar === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

function getBigrams(str: string): Map<string, number> {
  const map = new Map<string, number>();
  if (str.length < 2) return map;
  for (let i = 0; i < str.length - 1; i += 1) {
    const bg = str.slice(i, i + 2);
    map.set(bg, (map.get(bg) ?? 0) + 1);
  }
  return map;
}

function bigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  const aMap = getBigrams(a);
  const bMap = getBigrams(b);
  let intersection = 0;
  for (const [bg, countA] of aMap.entries()) {
    const countB = bMap.get(bg);
    if (countB) {
      intersection += Math.min(countA, countB);
    }
  }
  return (2 * intersection) / (a.length - 1 + (b.length - 1));
}

function computeFuzzySimilarity(query: string, candidate: string): number {
  if (!query || !candidate) return 0;
  if (query === candidate) return 1;

  // Substring containment boost
  if (candidate.includes(query) || query.includes(candidate)) {
    const lenRatio = Math.min(query.length, candidate.length) / Math.max(query.length, candidate.length);
    return 0.72 + lenRatio * 0.25;
  }

  // Sliding-window best Levenshtein when candidate is longer than query
  const maxLen = Math.max(query.length, candidate.length);
  const fullDist = levenshteinDistance(query, candidate);
  let levSim = 1 - fullDist / maxLen;

  if (candidate.length > query.length + 2 && query.length >= 3) {
    const winLen = query.length;
    let bestWindowSim = 0;
    const step = candidate.length > 24 ? 2 : 1;
    for (let i = 0; i <= candidate.length - winLen; i += step) {
      const slice = candidate.slice(i, i + winLen);
      const d = levenshteinDistance(query, slice);
      const s = 1 - d / winLen;
      if (s > bestWindowSim) bestWindowSim = s;
    }
    levSim = Math.max(levSim, bestWindowSim * 0.9);
  }

  const dice = bigramDice(query, candidate);

  // Common prefix bonus
  let prefix = 0;
  const minLen = Math.min(query.length, candidate.length);
  while (prefix < minLen && query[prefix] === candidate[prefix]) {
    prefix += 1;
  }
  const prefixBonus = Math.min(0.16, (prefix / Math.max(3, minLen)) * 0.16);

  return Math.min(0.99, levSim * 0.56 + dice * 0.44 + prefixBonus);
}

/**
 * Returns 3–5 closest real search terms from expertise, category, and faculty
 * using hybrid Levenshtein distance + character bigram similarity.
 */
export function findFuzzySuggestions(
  rawQuery: string,
  vocabulary: VocabularyTerm[],
  limit = 5,
): VocabularyTerm[] {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized || vocabulary.length === 0) return [];

  const tokens = getSearchTokens(rawQuery);
  const scored: { item: VocabularyTerm; score: number }[] = [];

  for (const item of vocabulary) {
    if (item.normalized === normalized) continue;

    let bestSim = computeFuzzySimilarity(normalized, item.normalized);
    if (tokens.length > 1) {
      let tokenSum = 0;
      let tokenMax = 0;
      for (const token of tokens) {
        const s = computeFuzzySimilarity(token, item.normalized);
        tokenSum += s;
        if (s > tokenMax) tokenMax = s;
      }
      bestSim = Math.max(bestSim, tokenMax * 0.78 + (tokenSum / tokens.length) * 0.22);
    }

    // Small boost for higher-frequency terms and main categories
    const freqBoost = Math.min(0.08, Math.log10(item.count + 1) * 0.04);
    const sourceBoost = item.source === 'category' ? 0.04 : item.source === 'expertise' ? 0.02 : 0;
    const totalScore = bestSim + freqBoost + sourceBoost;

    if (totalScore >= 0.26) {
      scored.push({ item, score: totalScore });
    }
  }

  scored.sort((a, b) => b.score - a.score || b.item.count - a.item.count);

  const result: VocabularyTerm[] = [];
  const seen = new Set<string>();
  for (const entry of scored) {
    if (result.length >= limit) break;
    // Avoid near-duplicate suggestions where one completely wraps another already picked
    const tooSimilar = result.some(
      (picked) =>
        picked.normalized === entry.item.normalized ||
        (picked.normalized.length > 4 &&
          entry.item.normalized.length > 4 &&
          (picked.normalized.includes(entry.item.normalized) ||
            entry.item.normalized.includes(picked.normalized))),
    );
    if (!tooSimilar && !seen.has(entry.item.normalized)) {
      seen.add(entry.item.normalized);
      result.push(entry.item);
    }
  }

  // Fallback to top categories/terms if query was completely gibberish
  if (result.length < 3) {
    const fallbackPool = vocabulary
      .filter((v) => v.source === 'category' || v.count >= 4)
      .sort((a, b) => b.count - a.count);
    for (const item of fallbackPool) {
      if (result.length >= Math.min(4, limit)) break;
      if (!seen.has(item.normalized)) {
        seen.add(item.normalized);
        result.push(item);
      }
    }
  }

  return result;
}

/**
 * Recommends up to 4 relevant experts when exact search returns 0 results,
 * based on the fuzzy suggestion terms and speaker profile richness.
 */
export function findRecommendedExperts(
  experts: Expert[],
  rawQuery: string,
  fuzzyTerms: VocabularyTerm[],
  limit = 4,
): Expert[] {
  if (experts.length === 0) return [];

  const suggestionStrings = fuzzyTerms.map((t) => t.normalized);
  const queryTokens = getSearchTokens(rawQuery);

  const scored = experts.map((expert) => {
    const expText = `${expert.expertise || ''} ${expert.category || ''} ${expert.faculty || ''} ${expert.department || ''}`.toLowerCase();
    const worksText = (expert.works || '').toLowerCase();
    let score = 0;

    suggestionStrings.forEach((term, idx) => {
      const rankWeight = Math.max(1, suggestionStrings.length - idx);
      if (expText.includes(term)) score += 30 * rankWeight;
      else if (worksText.includes(term)) score += 16 * rankWeight;
    });

    // Partial token fallback (at least 1 token from multi-word query matches)
    for (const token of queryTokens) {
      if (token.length >= 2 && expText.includes(token)) {
        score += 22;
      }
    }

    // Prefer experts with speaking history and profile photos on ties
    const tier = classifySpeakerTier(expert.works);
    score += tier * 3 + (isValidHttpUrl(expert.photoUrl) ? 1.5 : 0);

    return { expert, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((entry) => entry.expert);
}

/**
 * Extracts a clean first email address for mailto: links and clipboard copy,
 * stripping parenthetical notes such as "(อีเมลกลางกองวิจัยฯ)".
 */
export function extractBareEmail(email?: string | null): string | null {
  if (!hasText(email)) return null;
  const cleaned = email!.replace(/\([^)]*\)/g, '').trim();
  const first = cleaned.split(/[;,/\s]+/).find((part) => part.includes('@'));
  return first ? first.trim() : null;
}

/**
 * Determines whether a profile URL points to an individual page or a shared faculty directory.
 */
export function getProfileLinkKind(
  url: string | undefined | null,
  urlCounts: Map<string, number>,
): 'individual' | 'directory' | null {
  if (!isValidHttpUrl(url)) return null;
  const trimmed = url!.trim();
  const count = urlCounts.get(trimmed) ?? 0;
  if (count > 1 || DIR_URL_RE.test(trimmed)) {
    return 'directory';
  }
  return 'individual';
}

const THAI_PREFIX_REGEX =
  /^(?:(?:ศ\.|รศ\.|ผศ\.|อ\.|ดร\.|นพ\.|พญ\.|ภก\.|ภญ\.|ทพ\.|ทพญ\.|สพ\.ญ\.|น\.สพ\.|ว่าที่\s*ร\.ต\.|พ\.ต\.ท\.|พ\.ต\.ต\.|ร\.ต\.อ\.|ร\.ต\.ท\.|ร\.ต\.ต\.|นาย|นางสาว|นาง|ม\.ล\.|ม\.ร\.ว\.|ด\.ช\.|ด\.ญ\.|Prof\.|Assoc\.\s*Prof\.|Asst\.\s*Prof\.|Dr\.|Mr\.|Ms\.|Mrs\.)\s*)+/i;

const THAI_LEADING_VOWELS = new Set(['เ', 'แ', 'โ', 'ใ', 'ไ']);

function extractLeadChar(word: string): string {
  const cleaned = word.replace(/^[^ก-๙A-Za-z]+/, '');
  if (!cleaned) return '';
  if (THAI_LEADING_VOWELS.has(cleaned[0]) && cleaned.length > 1 && /[ก-ฮ]/.test(cleaned[1])) {
    return cleaned[1];
  }
  return cleaned[0].toUpperCase();
}

/**
 * Extracts clean 1-2 character initials from a Thai or English full name,
 * stripping common academic and honorific prefixes.
 */
export function getInitials(fullName?: string): string {
  if (!hasText(fullName)) return 'UB';

  const withoutParens = fullName!.replace(/\([^)]*\)/g, '').trim();
  const stripped = withoutParens.replace(THAI_PREFIX_REGEX, '').trim() || withoutParens;
  const parts = stripped.split(/\s+/).filter(Boolean);

  if (parts.length === 0) return 'UB';
  if (parts.length === 1) {
    return extractLeadChar(parts[0]) || stripped.slice(0, 2);
  }

  const first = extractLeadChar(parts[0]);
  const last = extractLeadChar(parts[parts.length - 1]);
  return `${first}${last}` || stripped.slice(0, 2);
}

/**
 * Splits semicolon-separated academic records (such as degrees or works) into clean entries.
 */
export function splitSemicolonItems(text?: string | null): string[] {
  if (!hasText(text)) return [];
  return text!
    .split(/\s*;\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Formats an ISO timestamp into readable Thai Buddhist Era date.
 */
export function formatThaiDate(isoString?: string | null): string | null {
  if (!hasText(isoString)) return null;
  const date = new Date(isoString!);
  if (Number.isNaN(date.getTime())) return isoString!.trim();
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Escapes special characters in a string for safe RegExp construction.
 */
export function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
