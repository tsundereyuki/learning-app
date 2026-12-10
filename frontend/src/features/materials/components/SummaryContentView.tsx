import type { SummaryContent } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { SectionHeading } from "./SectionHeading";
import { SourceRefList } from "./SourceRefList";

interface SummaryContentViewProps {
  content: SummaryContent;
  sourceId: string | null;
}

export function SummaryContentView({ content, sourceId }: SummaryContentViewProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const keyPoints = content.keyPoints ?? [];
  const sections = content.sections ?? [];
  const glossary = content.glossary ?? [];
  const limitations = content.limitations ?? [];

  return (
    <View>
      {content.overview ? (
        <>
          <SectionHeading title={i18n.t("material.overview")} />
          <Text style={styles.body}>{content.overview}</Text>
        </>
      ) : null}

      {keyPoints.length > 0 ? (
        <>
          <SectionHeading title={i18n.t("material.keyPoints")} />
          <View style={styles.card}>
            {keyPoints.map((point, index) => (
              <View
                key={`keypoint-${index}-${point.text}`}
                style={[styles.keyPoint, index > 0 && styles.divided]}
              >
                <View style={styles.keyPointIndex}>
                  <Text style={styles.keyPointIndexText}>{index + 1}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={styles.body}>{point.text}</Text>
                  <SourceRefList refs={point.sourceRefs} sourceId={sourceId} />
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {sections.length > 0 ? (
        <>
          <SectionHeading title={i18n.t("material.sections")} />
          {sections.map((section, index) => (
            <View key={`section-${index}-${section.heading}`} style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionHeading}>
                {section.heading}
              </Text>
              <Text style={styles.body}>{section.body}</Text>
              <SourceRefList refs={section.sourceRefs} sourceId={sourceId} />
            </View>
          ))}
        </>
      ) : null}

      {glossary.length > 0 ? (
        <>
          <SectionHeading title={i18n.t("material.glossary")} />
          <View style={styles.card}>
            {glossary.map((item, index) => (
              <View
                key={`glossary-${index}-${item.term}`}
                style={[styles.glossaryRow, index > 0 && styles.divided]}
              >
                <Text style={styles.term}>{item.term}</Text>
                <Text style={styles.definition}>{item.definition}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {limitations.length > 0 ? (
        <>
          <SectionHeading title={i18n.t("material.limitations")} />
          <View style={styles.notice}>
            {limitations.map((limitation, index) => (
              <View key={`limitation-${index}-${limitation}`} style={styles.noticeRow}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={theme.colors.onWarningContainer}
                  style={styles.noticeIcon}
                />
                <Text style={styles.noticeText}>{limitation}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    body: {
      fontSize: 15,
      lineHeight: 24,
      color: theme.colors.onSurface,
    },
    card: {
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 16,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
    },
    keyPoint: {
      flexDirection: "row",
      gap: 12,
      paddingVertical: 14,
    },
    keyPointIndex: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: theme.colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 1,
    },
    keyPointIndexText: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.colors.onPrimaryContainer,
    },
    section: {
      marginBottom: 20,
    },
    sectionHeading: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.colors.onSurface,
      marginBottom: 6,
    },
    glossaryRow: {
      paddingVertical: 12,
      gap: 4,
    },
    term: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    definition: {
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onSurfaceVariant,
    },
    notice: {
      borderRadius: tokens.radii.lg,
      backgroundColor: theme.colors.warningContainer,
      padding: 16,
      gap: 10,
    },
    noticeRow: {
      flexDirection: "row",
      gap: 10,
    },
    noticeIcon: {
      marginTop: 2,
    },
    noticeText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onWarningContainer,
    },
  });
