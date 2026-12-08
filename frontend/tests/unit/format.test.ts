/**
 * Formatting helper tests (contract Section 13): dates have to be rendered in
 * the active UI language (Thai by default, English as alternative).
 */
import { formatBytes, formatDate } from "@/lib/format";

const SAMPLE = "2026-03-15T09:30:00.000Z";

describe("formatDate", () => {
  it("formats a date in Thai by default", () => {
    const th = formatDate(SAMPLE);
    // Thai Buddhist era - the year is offset by 543.
    expect(th).toContain("2569");
    expect(th).not.toContain("2026");
  });

  it("uses Thai month names", () => {
    expect(formatDate("2024-01-15T10:30:00", "th")).toContain("ม.ค.");
  });

  it("formats a date in English", () => {
    const en = formatDate(SAMPLE, "en");
    expect(en).toContain("2026");
    expect(en).not.toContain("2569");
    expect(en).toContain("Mar");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatDate("not-a-date", "en")).toBe("");
  });

  it("accepts a Date instance and a timestamp", () => {
    const date = new Date(SAMPLE);
    expect(formatDate(date, "en")).toBe(formatDate(date.getTime(), "en"));
  });

  it("honours custom Intl options", () => {
    expect(formatDate(SAMPLE, "en", { year: "2-digit" })).toContain("26");
    expect(formatDate(SAMPLE, "en", { hour: "2-digit", minute: "2-digit" })).toMatch(
      /\d{1,2}:\d{2}/,
    );
  });
});

describe("formatBytes", () => {
  it("uses binary units", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1024 * 1024 * 3)).toBe("3.0 MB");
    expect(formatBytes(1024 ** 3)).toBe("1.0 GB");
  });

  it("never renders an undefined unit", () => {
    expect(formatBytes(1024 ** 5)).toBe("1024.0 TB");
    expect(formatBytes(0.5)).toMatch(/^\d+ B$/);
    expect(formatBytes(-1)).toBe("0 B");
    expect(formatBytes(Number.NaN)).toBe("0 B");
  });
});
