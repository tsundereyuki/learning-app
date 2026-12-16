import { Card as RnrCard } from "@/components/reusables/ui/card";
import { cn } from "@/components/reusables/utils";
import { type Spacing, tokens } from "@/theme/tokens";
import type React from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

export interface CardProps {
  children?: React.ReactNode;
  /** `outlined` (default) is the shadcn card, `elevated` adds a shadow, `filled` a muted fill. */
  variant?: "outlined" | "elevated" | "filled";
  /** Inner padding from the spacing scale. Defaults to `lg` (16). */
  padding?: Spacing;
  /** Makes the whole card pressable. */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const VARIANT_CLASS: Record<NonNullable<CardProps["variant"]>, string> = {
  outlined: "",
  elevated: "shadow-md shadow-black/10",
  filled: "bg-muted border-transparent shadow-none",
};

/** A container for a group of related content, built on the Reusables `Card`. */
export function Card({
  children,
  variant = "outlined",
  padding = "lg",
  onPress,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  style,
  testID,
}: CardProps) {
  // Reusables cards lay out children with a 24pt gap and vertical padding;
  // NoteSpark cards control their own spacing, so reset both.
  const className = cn("gap-0 py-0", VARIANT_CLASS[variant]);
  const inner = { padding: tokens.spacing[padding] };

  if (!onPress) {
    return (
      <RnrCard testID={testID} className={className} style={[inner, style]}>
        {children}
      </RnrCard>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="active:opacity-70"
    >
      <RnrCard className={className} style={[inner, style]}>
        {children}
      </RnrCard>
    </Pressable>
  );
}
