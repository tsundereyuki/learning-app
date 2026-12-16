import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { Image } from "expo-image";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

interface ReviewPhotoPagerProps {
  photos: string[];
  index: number;
  onIndexChange: (index: number) => void;
}

/** Swipeable full-width preview of the captured pages plus a thumbnail rail. */
export function ReviewPhotoPager({ photos, index, onIndexChange }: ReviewPhotoPagerProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [width, setWidth] = useState(0);
  const pagerRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Keep the pager in sync when the index changes from outside (thumbnail tap, removal).
  useEffect(() => {
    if (width > 0) pagerRef.current?.scrollTo({ x: index * width, animated: true });
  }, [index, width]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    onIndexChange(Math.min(Math.max(next, 0), photos.length - 1));
  };

  return (
    <View style={styles.container}>
      <View style={styles.pager} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
          >
            {photos.map((uri, photoIndex) => (
              <View key={uri} style={[styles.page, { width }]}>
                <Image
                  source={{ uri }}
                  style={styles.image}
                  contentFit="contain"
                  accessibilityLabel={i18n.t("capture.pageLabel", { page: photoIndex + 1 })}
                />
              </View>
            ))}
          </ScrollView>
        ) : null}
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {i18n.t("source.pageOf", { page: index + 1, total: photos.length })}
          </Text>
        </View>
      </View>

      {photos.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rail}
        >
          {photos.map((uri, photoIndex) => {
            const selected = photoIndex === index;
            return (
              <Pressable
                key={uri}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={i18n.t("capture.pageLabel", { page: photoIndex + 1 })}
                onPress={() => onIndexChange(photoIndex)}
                style={[styles.thumb, selected && styles.thumbSelected]}
              >
                <Image source={{ uri }} style={styles.image} contentFit="cover" />
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: tokens.spacing.md,
    },
    pager: {
      height: 380,
      borderRadius: tokens.radii.lg,
      overflow: "hidden",
      backgroundColor: theme.colors.surfaceVariant,
    },
    page: {
      height: "100%",
    },
    image: {
      width: "100%",
      height: "100%",
    },
    counter: {
      position: "absolute",
      top: tokens.spacing.md,
      alignSelf: "center",
      paddingHorizontal: tokens.spacing.md,
      paddingVertical: tokens.spacing.xxs,
      borderRadius: tokens.radii.full,
      backgroundColor: "rgba(15, 23, 42, 0.7)",
    },
    counterText: {
      ...tokens.typography.caption,
      color: "#FFFFFF",
      fontWeight: "600",
    },
    rail: {
      gap: tokens.spacing.sm,
    },
    thumb: {
      width: 48,
      height: 64,
      borderRadius: tokens.radii.sm,
      overflow: "hidden",
      borderWidth: 2,
      borderColor: "transparent",
      opacity: 0.7,
    },
    thumbSelected: {
      borderColor: theme.colors.primary,
      opacity: 1,
    },
  });
