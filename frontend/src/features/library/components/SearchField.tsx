import { TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name="magnify"
        size={tokens.iconSize.md}
        color={theme.colors.onSurfaceVariant}
      />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        clearButtonMode="never"
        testID="library-search"
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText("")}
          accessibilityRole="button"
          accessibilityLabel={i18n.t("library.clearSearch")}
          hitSlop={8}
          style={styles.clear}
        >
          <MaterialCommunityIcons
            name="close-circle"
            size={tokens.iconSize.md - 2}
            color={theme.colors.outline}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.sm,
      minHeight: tokens.layout.controlHeight - 4,
      paddingHorizontal: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    input: {
      flex: 1,
      ...tokens.typography.body,
      color: theme.colors.onSurface,
      paddingVertical: tokens.spacing.sm,
    },
    clear: { padding: tokens.spacing.xxs },
  });
