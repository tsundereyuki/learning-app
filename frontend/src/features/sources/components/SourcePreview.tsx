import { authHeaders, sourceFileUrl } from "@/api/client";
import { getSourceText } from "@/api/endpoints/sources";
import { queryKeys } from "@/api/queryKeys";
import type { Source } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SectionCard } from "./SectionCard";

const EXCERPT_CHARS = 420;

/** Preview of a processed source: the photos, or the start of the extracted text. */
export function SourcePreview({ source }: { source: Source }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <SectionCard title={i18n.t("source.previewSection")}>
      {source.kind === "images" ? (
        <ImagePager source={source} />
      ) : (
        <TextExcerpt sourceId={source.id} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t("source.fullTextAction")}
        onPress={() => router.push(`/source/${source.id}/text`)}
        style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
      >
        <MaterialCommunityIcons
          name="text-box-search-outline"
          size={tokens.iconSize.md}
          color={theme.colors.primary}
        />
        <Text style={styles.linkLabel}>{i18n.t("source.fullTextAction")}</Text>
        <MaterialCommunityIcons
          name="chevron-right"
          size={tokens.iconSize.md}
          color={theme.colors.primary}
        />
      </Pressable>
    </SectionCard>
  );
}

function ImagePager({ source }: { source: Source }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const count = Math.max(source.fileCount || 0, source.pageCount || 0, 1);

  // The file endpoint is authenticated: load the token before the first request
  // instead of firing an unauthenticated (401) request first.
  useEffect(() => {
    let active = true;
    Promise.resolve(authHeaders())
      .then((value) => {
        if (active) setHeaders(value);
      })
      .catch(() => {
        if (active) setHeaders({});
      });
    return () => {
      active = false;
    };
  }, []);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    setPage(Math.min(Math.max(next, 0), count - 1));
  };

  return (
    <View>
      <View style={styles.pager} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {headers && width > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
          >
            {Array.from({ length: count }, (_unused, index) => index).map((index) => (
              <View key={index} style={[styles.page, { width }]}>
                {failed[index] ? (
                  <View style={styles.placeholder}>
                    <MaterialCommunityIcons
                      name="image-broken-variant"
                      size={tokens.iconSize.xl}
                      color={theme.colors.outline}
                    />
                    <Text style={styles.placeholderText}>
                      {i18n.t("source.previewUnavailable")}
                    </Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: sourceFileUrl(source.id, index), headers }}
                    style={styles.image}
                    contentFit="contain"
                    transition={tokens.duration.normal}
                    accessibilityLabel={i18n.t("source.pageOf", { page: index + 1, total: count })}
                    onError={() => setFailed((previous) => ({ ...previous, [index]: true }))}
                  />
                )}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.placeholder}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        )}
      </View>
      {count > 1 ? (
        <Text style={styles.pageCounter}>
          {i18n.t("source.pageOf", { page: page + 1, total: count })}
        </Text>
      ) : null}
    </View>
  );
}

function TextExcerpt({ sourceId }: { sourceId: string }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const query = useQuery({
    queryKey: [...queryKeys.sourceText(sourceId), "preview"],
    queryFn: () => getSourceText(sourceId, { limit: 2 }),
  });

  if (query.isPending) {
    return (
      <View style={styles.excerptLoading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  const text = (query.data?.items ?? [])
    .map((chunk) => chunk.text)
    .join("\n\n")
    .trim();
  if (!text) {
    return <Text style={styles.excerptEmpty}>{i18n.t("source.previewUnavailable")}</Text>;
  }
  const excerpt =
    text.length > EXCERPT_CHARS ? `${text.slice(0, EXCERPT_CHARS).trimEnd()}...` : text;
  return (
    <View style={styles.excerpt}>
      <Text style={styles.excerptText} selectable>
        {excerpt}
      </Text>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    pager: {
      height: 320,
      borderRadius: tokens.radii.md,
      overflow: "hidden",
      backgroundColor: theme.colors.surfaceVariant,
    },
    page: {
      height: "100%",
      alignItems: "center",
      justifyContent: "center",
    },
    image: {
      width: "100%",
      height: "100%",
    },
    placeholder: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: tokens.spacing.sm,
    },
    placeholderText: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    pageCounter: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
      marginTop: tokens.spacing.sm,
    },
    excerpt: {
      padding: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    excerptText: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurface,
    },
    excerptLoading: {
      paddingVertical: tokens.spacing.xl,
      alignItems: "center",
    },
    excerptEmpty: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurfaceVariant,
    },
    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.sm,
      minHeight: tokens.layout.minTouchTarget,
      paddingHorizontal: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
    },
    linkRowPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    linkLabel: {
      ...tokens.typography.label,
      color: theme.colors.primary,
      flex: 1,
    },
  });
