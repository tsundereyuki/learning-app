/**
 * The NoteSpark UI kit: generic, theme-aware building blocks.
 * Feature-specific components live in `@/components/study`, `@/components/chat`
 * and `@/components/source`; everything is also re-exported from `@/components`.
 */
export { Badge, type BadgeTone, Chip, badgeColors } from "./Badge";
export { Banner, type BannerVariant } from "./Banner";
export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
  DestructiveButton,
  GhostButton,
  IconButton,
  type IconButtonProps,
  PrimaryButton,
  SecondaryButton,
} from "./Buttons";
export { Card, type CardProps } from "./Card";
export { ConfirmDialog } from "./ConfirmDialog";
export { Divider } from "./Divider";
export { EmptyState, type EmptyStateProps } from "./EmptyState";
export { ErrorState } from "./ErrorState";
export {
  GlassSurface,
  type GlassSurfaceDecision,
  type GlassSurfaceVariant,
  selectGlassSurfaceVariant,
} from "./GlassSurface";
export { Icon, type IconName, type IconProps, isIconName } from "./Icon";
export { ListItem, type ListItemProps } from "./ListItem";
export { LoadingState } from "./LoadingState";
export { MarkdownLiteText } from "./MarkdownLiteText";
export { ProgressBar } from "./ProgressBar";
export { GENERATE_STAGES, ProgressSteps, SOURCE_STAGES, stageIndex } from "./ProgressSteps";
export { Screen, type ScreenProps } from "./Screen";
export { ScreenHeader, type ScreenHeaderProps } from "./ScreenHeader";
export { SectionHeader } from "./SectionHeader";
export { Skeleton, SkeletonList } from "./Skeleton";
export { TextField, type TextFieldProps } from "./TextField";
export {
  Text,
  TextInput,
  type TextInputHandle,
  type TextInputProps,
  type TextProps,
  type TextTone,
} from "./Typography";
export { useKeyboardHeight } from "./useKeyboardHeight";
