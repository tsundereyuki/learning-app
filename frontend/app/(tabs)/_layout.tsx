import "@/i18n";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type SfSymbol = NonNullable<
  Extract<ComponentProps<typeof NativeTabs.Trigger.Icon>, { sf?: unknown }>["sf"]
>;

interface TabDefinition {
  name: "home" | "library" | "chat" | "history" | "settings";
  labelKey: string;
  icon: { active: IconName; inactive: IconName };
  sf: SfSymbol;
}

/** Single source of truth for the tab order, labels and icons on every platform. */
const TABS: readonly TabDefinition[] = [
  {
    name: "home",
    labelKey: "navigation.home",
    icon: { active: "home-variant", inactive: "home-variant-outline" },
    sf: { default: "house", selected: "house.fill" },
  },
  {
    name: "library",
    labelKey: "navigation.library",
    icon: { active: "bookshelf", inactive: "bookshelf" },
    sf: { default: "books.vertical", selected: "books.vertical.fill" },
  },
  {
    name: "chat",
    labelKey: "navigation.chat",
    icon: { active: "message-text", inactive: "message-text-outline" },
    sf: {
      default: "bubble.left.and.bubble.right",
      selected: "bubble.left.and.bubble.right.fill",
    },
  },
  {
    name: "history",
    labelKey: "navigation.historyTab",
    icon: { active: "chart-box", inactive: "chart-box-outline" },
    sf: "chart.bar.xaxis",
  },
  {
    name: "settings",
    labelKey: "navigation.settings",
    icon: { active: "cog", inactive: "cog-outline" },
    sf: { default: "gearshape", selected: "gearshape.fill" },
  },
];

export default function TabsLayout() {
  return Platform.OS === "ios" ? <IOSNativeTabs /> : <MaterialTabs />;
}

function IOSNativeTabs() {
  const theme = useAppTheme();
  // Subscribing to i18n re-renders the labels when the UI language changes.
  const { t } = useTranslation();

  return (
    <NativeTabs
      tintColor={theme.colors.primary}
      iconColor={{ default: theme.colors.onSurfaceVariant, selected: theme.colors.primary }}
      labelStyle={{
        default: { color: theme.colors.onSurfaceVariant, fontSize: 10, fontWeight: "500" },
        selected: { color: theme.colors.primary, fontSize: 10, fontWeight: "600" },
      }}
      minimizeBehavior="never"
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} />
          <NativeTabs.Trigger.Label>{t(tab.labelKey)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      <NativeTabs.Trigger name="index" hidden />
    </NativeTabs>
  );
}

const BAR_HEIGHT = 64;

function MaterialTabs() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Do not re-render tabs that are not on screen.
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: theme.colors.background },
        tabBarActiveTintColor: theme.colors.onSurface,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: BAR_HEIGHT + insets.bottom,
          paddingTop: tokens.spacing.sm,
          paddingBottom: Math.max(insets.bottom, tokens.spacing.sm),
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      {TABS.map((tab) => {
        const label = t(tab.labelKey);
        return (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: label,
              tabBarAccessibilityLabel: label,
              tabBarIcon: ({ focused }) => (
                <View
                  style={[
                    styles.indicator,
                    focused && { backgroundColor: theme.colors.secondaryContainer },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={focused ? tab.icon.active : tab.icon.inactive}
                    size={tokens.iconSize.md + 2}
                    color={
                      focused ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant
                    }
                  />
                </View>
              ),
              tabBarLabel: ({ focused }) => (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: focused ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
                      fontWeight: focused ? "600" : "500",
                    },
                  ]}
                >
                  {label}
                </Text>
              ),
            }}
          />
        );
      })}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  item: {
    paddingHorizontal: tokens.spacing.xxs,
  },
  indicator: {
    width: 56,
    height: 30,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: tokens.spacing.xxs,
  },
});
