export interface RawPageText {
  page: number | null;
  text: string;
}

export interface Chunk {
  idx: number;
  page: number | null;
  text: string;
  charCount: number;
}

const PARAGRAPH_SEPARATOR = "\n\n";
const wordSegmenter = new Intl.Segmenter("th", { granularity: "word" });
const sentenceSegmenter = new Intl.Segmenter("th", { granularity: "sentence" });

/**
 * Packs page text into chunks of at most `targetChars`, preferring paragraph, then sentence,
 * then word boundaries (Thai-aware via Intl.Segmenter). Consecutive chunks share up to
 * `overlapChars` of trailing context. Each chunk records the page where it started.
 */
export function chunkPages(pages: RawPageText[], targetChars = 3500, overlapChars = 300): Chunk[] {
  const chunks: Chunk[] = [];
  let current = "";
  let startPage: number | null = null;

  const emit = (nextPage: number | null) => {
    const text = current.trim();
    if (text) {
      chunks.push({ idx: chunks.length, page: startPage, text, charCount: text.length });
    }
    current = text ? overlapTail(text, overlapChars) : "";
    startPage = nextPage;
  };

  const fits = (separator: string, piece: string) =>
    current.length + (current ? separator.length : 0) + piece.length <= targetChars;

  const add = (piece: string, separator: string, page: number | null) => {
    if (current && !fits(separator, piece)) emit(page);
    // Drop the carried overlap if it leaves no room for the new piece.
    if (current && !fits(separator, piece)) current = "";
    if (startPage === null) startPage = page;
    current = current ? `${current}${separator}${piece}` : piece;
  };

  for (const { page, text } of pages) {
    for (const rawParagraph of text.trim().split(/\n\s*\n+/)) {
      const paragraph = rawParagraph.trim();
      if (!paragraph) continue;

      const paragraphFits = paragraph.length <= targetChars;
      const chunkNearlyFull = current.length >= targetChars - overlapChars;
      if (fits(PARAGRAPH_SEPARATOR, paragraph) || (paragraphFits && chunkNearlyFull)) {
        add(paragraph, PARAGRAPH_SEPARATOR, page);
        continue;
      }

      // Fill the current chunk sentence by sentence, splitting oversized sentences on words.
      let separator = PARAGRAPH_SEPARATOR;
      for (const sentence of segments(sentenceSegmenter, paragraph)) {
        const pieces =
          sentence.length <= targetChars ? [sentence] : splitOversized(sentence, targetChars);
        for (const piece of pieces) {
          add(piece, separator, page);
          separator = "";
        }
      }
    }
  }

  emit(null);
  return chunks;
}

function segments(segmenter: Intl.Segmenter, text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/** Splits text longer than `maxChars` on word boundaries, hard-slicing any single giant word. */
function splitOversized(text: string, maxChars: number): string[] {
  const pieces: string[] = [];
  for (const word of segments(wordSegmenter, text)) {
    for (let i = 0; i < word.length; i += maxChars) {
      pieces.push(word.slice(i, i + maxChars));
    }
  }
  return pieces;
}

/** Returns roughly the last `overlapChars` of text, starting on a word boundary. */
function overlapTail(text: string, overlapChars: number): string {
  if (overlapChars <= 0) return "";
  if (text.length <= overlapChars) return text;
  const words = segments(wordSegmenter, text.slice(-overlapChars));
  // The first segment is likely a partial word cut by the slice; drop it.
  return (words.length > 1 ? words.slice(1).join("") : words.join("")).trim();
}
