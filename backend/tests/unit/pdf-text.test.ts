import { describe, expect, it } from "bun:test";
import { looksGarbled, normalizePdfText } from "../../src/processing/pdf.ts";
import { sniffBytes } from "../../src/processing/sniff.ts";
import { retryDelayMs } from "../../src/worker/loop.ts";

describe("PDF text layer", () => {
  it("keeps line and paragraph breaks while collapsing spaces", () => {
    expect(normalizePdfText("Title  \n\n\n\nBody   text\t here\r\nnext")).toBe(
      "Title\n\nBody text here\nnext",
    );
  });

  it("flags legacy-encoded Thai and private-use glyphs as garbled", () => {
    expect(looksGarbled("¡ÒÃÊÑ§à¤ÃÒÐËìáÊ§ ¢Í§¾×ª")).toBe(true);
    expect(looksGarbled(" ")).toBe(true);
    expect(looksGarbled("การสังเคราะห์ด้วยแสงของพืช")).toBe(false);
    expect(looksGarbled("Photosynthesis happens in chloroplasts.")).toBe(false);
  });
});

describe("Sniffer edge cases", () => {
  it("accepts UTF-16 text with a byte-order mark", () => {
    expect(sniffBytes(new Uint8Array([0xff, 0xfe, 0x41, 0x00])).sourceKind).toBe("txt");
  });

  it("does not mistake other zip-based Office files for DOCX", () => {
    const xlsx = new TextEncoder().encode("PK\u0003\u0004[Content_Types].xml xl/workbook.xml");
    expect(sniffBytes(xlsx).sourceKind).toBe("unsupported");
    const docx = new TextEncoder().encode("PK\u0003\u0004[Content_Types].xml word/document.xml");
    expect(sniffBytes(docx).sourceKind).toBe("docx");
  });
});

describe("Worker retry backoff", () => {
  it("grows exponentially and stays capped", () => {
    expect(retryDelayMs(1)).toBeGreaterThanOrEqual(8_000);
    expect(retryDelayMs(1)).toBeLessThanOrEqual(12_000);
    expect(retryDelayMs(2)).toBeGreaterThanOrEqual(32_000);
    expect(retryDelayMs(20)).toBeLessThanOrEqual(12 * 60_000);
  });
});
