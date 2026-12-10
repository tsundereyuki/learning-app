import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { useContext } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  type RefreshControlProps,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { type Edge, SafeAreaInsetsContext } from "react-native-safe-area-context";

export interface ScreenProps {
  children?: React.ReactNode;
  /** Wrap the content in a ScrollView. */
  scroll?: boolean;
  /** Safe-area edges to pad. Defaults to top and bottom (tab screens usually only need top). */
  edges?: Edge[];
  /** Add the standard horizontal screen padding. */
  padded?: boolean;
  /** Avoid the software keyboard (forms, chat). */
  keyboardAvoiding?: boolean;
  /** A header rendered above the (scrolling) content. */
  header?: React.ReactNode;
  /** A footer pinned below the content, e.g. a primary action. */
  footer?: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const ZERO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * The root container of a screen: theme background, safe areas, optional
 * scrolling, keyboard avoidance and a centered max content width on tablets.
 */
export function Screen({
  children,
  scroll = false,
  edges = ["top", "bottom"],
  padded = true,
  keyboardAvoiding = false,
  header,
  footer,
  refreshControl,
  style,
  contentContainerStyle,
  testID,
}: ScreenProps) {
  const { colors } = useAppTheme();
  // Read the context directly so the screen still renders without a provider (tests).
  const insets = useContext(SafeAreaInsetsContext) ?? ZERO_INSETS;
  const safeArea: ViewStyle = {
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingBottom: edges.includes("bottom") && !footer ? insets.bottom : 0,
    paddingLeft: edges.includes("left") ? insets.left : 0,
    paddingRight: edges.includes("right") ? insets.right : 0,
  };
  const content: StyleProp<ViewStyle> = [
    styles.content,
    padded && styles.padded,
    contentContainerStyle,
  ];

  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.scrollContent, content]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, content]}>{children}</View>
  );

  const inner = (
    <View
      testID={testID}
      style={[styles.flex, { backgroundColor: colors.background }, safeArea, style]}
    >
      {header}
      {body}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: colors.outlineVariant,
              backgroundColor: colors.background,
              paddingBottom: tokens.spacing.lg + (edges.includes("bottom") ? insets.bottom : 0),
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );

  if (!keyboardAvoiding) return inner;
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {inner}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: "100%", maxWidth: tokens.layout.maxContentWidth, alignSelf: "center" },
  scrollContent: { flexGrow: 1, paddingBottom: tokens.spacing["3xl"] },
  padded: { paddingHorizontal: tokens.layout.screenPadding },
  footer: {
    paddingHorizontal: tokens.layout.screenPadding,
    paddingTop: tokens.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
