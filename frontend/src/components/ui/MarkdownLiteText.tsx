import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, type TextStyle } from "react-native";

interface MarkdownLiteTextProps {
  content: string;
  style?: StyleProp<TextStyle>;
  selectable?: boolean;
}

interface Segment {
  text: string;
  bold: boolean;
  key: string;
}

interface ParsedLine {
  key: string;
  isBullet: boolean;
  /** 1 for "# ", 2 for "## " / "### "; 0 for body text. */
  heading: 0 | 1 | 2;
  segments: Segment[];
}

/**
 * Split a line into bold/plain segments. Every segment gets a stable key that
 * is derived from its text (plus the number of times the same text appears on
 * the line), so re-rendering never mixes up segment state.
 */
function parseSegments(text: string): Segment[] {
  const raw = text.split(/(\*\*[^*]+\*\*)/g);
  const occurrences = new Map<string, number>();

  return raw
    .filter((part) => part.length > 0)
    .map((part) => {
      const bold = part.startsWith("**") && part.endsWith("**");
      const content = bold ? part.slice(2, -2) : part;
      const occurrence = (occurrences.get(content) ?? 0) + 1;
      occurrences.set(content, occurrence);
      return {
        text: content,
        bold,
        key: `${bold ? "b" : "t"}-${content}-${occurrence}`,
      };
    });
}

/**
 * Minimal markdown: "#" headings, "- " / "* " bullets and **bold** only.
 * No HTML, no LaTeX.
 */
function parseContent(content: string): ParsedLine[] {
  return content.split("\n").map((rawLine, lineNumber): ParsedLine => {
    const line = rawLine.replace(/\s+$/, "");
    const headingMatch = /^(#{1,3})\s+(.*)$/.exec(line);
    const isBullet = !headingMatch && /^\s*[-*]\s+/.test(line);
    const textToParse = headingMatch
      ? headingMatch[2]
      : isBullet
        ? line.replace(/^\s*[-*]\s+/, "")
        : line;
    return {
      key: `line-${lineNumber}`,
      isBullet,
      heading: headingMatch ? (headingMatch[1].length === 1 ? 1 : 2) : 0,
      segments: parseSegments(textToParse),
    };
  });
}

export function MarkdownLiteText({ content, style, selectable = true }: MarkdownLiteTextProps) {
  const { colors } = useAppTheme();
  const lines = parseContent(content);

  return (
    <>
      {lines.map((line) => (
        <Text
          key={line.key}
          selectable={selectable}
          style={[
            styles.line,
            { color: colors.onSurface },
            style,
            line.heading === 1 ? styles.h1 : line.heading === 2 ? styles.h2 : null,
          ]}
        >
          {line.isBullet ? "• " : ""}
          {line.segments.map((segment) =>
            segment.bold ? (
              <Text key={segment.key} style={styles.bold}>
                {segment.text}
              </Text>
            ) : (
              <Text key={segment.key}>{segment.text}</Text>
            ),
          )}
        </Text>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  line: {
    fontSize: tokens.typography.body.fontSize,
    lineHeight: 24, // >= 1.5x font size for Thai vowels & tone marks
    marginBottom: tokens.spacing.xs,
  },
  bold: {
    fontWeight: "700",
  },
  h1: { ...tokens.typography.title, marginTop: tokens.spacing.sm },
  h2: { ...tokens.typography.subtitle, marginTop: tokens.spacing.xs },
});
