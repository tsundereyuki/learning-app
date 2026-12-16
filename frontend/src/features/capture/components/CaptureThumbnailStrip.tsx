import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { type ComponentRef, useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { cameraChrome } from "./cameraChrome";

interface CaptureThumbnailStripProps {
  photos: string[];
  onRemove: (uri: string) => void;
}

/** The pages taken so far, newest on the right, each with a remove button. */
export function CaptureThumbnailStrip({ photos, onRemove }: CaptureThumbnailStripProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Keep the newest page in view.
  useEffect(() => {
    if (photos.length > 0) scrollRef.current?.scrollToEnd({ animated: true });
  }, [photos.length]);

  if (photos.length === 0) return null;

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {photos.map((uri, index) => (
        <View key={uri} style={styles.thumb}>
          <Image
            source={{ uri }}
            style={styles.image}
            contentFit="cover"
            accessibilityLabel={i18n.t("capture.pageLabel", { page: index + 1 })}
          />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{index + 1}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("capture.removePage", { page: index + 1 })}
            onPress={() => onRemove(uri)}
            hitSlop={tokens.spacing.sm}
            style={styles.remove}
          >
            <MaterialCommunityIcons name="close" size={12} color={cameraChrome.foreground} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.layout.screenPadding,
  },
  thumb: {
    width: 56,
    height: 72,
    borderRadius: tokens.radii.sm,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: cameraChrome.border,
    backgroundColor: cameraChrome.scrim,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    left: 3,
    bottom: 3,
    minWidth: 18,
    paddingHorizontal: 4,
    borderRadius: tokens.radii.full,
    backgroundColor: cameraChrome.scrim,
    alignItems: "center",
  },
  badgeText: {
    ...tokens.typography.caption,
    fontSize: 11,
    lineHeight: 16,
    color: cameraChrome.foreground,
  },
  remove: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cameraChrome.scrim,
  },
});
