import { Text } from "@/components/ui/Typography";
import { useUploadLimits } from "@/features/sources/hooks/useUploadLimits";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type CameraType, CameraView, type FlashMode, useCameraPermissions } from "expo-camera";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CameraPermissionView } from "./components/CameraPermissionView";
import { CaptureControls } from "./components/CaptureControls";
import { CaptureThumbnailStrip } from "./components/CaptureThumbnailStrip";
import { ChromeButton } from "./components/ChromeButton";
import { FrameGuide } from "./components/FrameGuide";
import { cameraChrome } from "./components/cameraChrome";
import { useCaptureSession } from "./hooks/useCaptureSession";

const FLASH_SEQUENCE: FlashMode[] = ["off", "auto", "on"];
const FLASH_ICONS = { off: "flash-off", auto: "flash-auto", on: "flash" } as const;

export default function CaptureScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const { maxImages } = useUploadLimits();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>("back");
  const [flash, setFlash] = useState<FlashMode>("off");
  const [ready, setReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  // Pause the camera while the review screen covers it.
  const [focused, setFocused] = useState(true);
  const session = useCaptureSession(cameraRef, maxImages);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    if (
      permission &&
      !permission.granted &&
      permission.canAskAgain &&
      permission.status === "undetermined"
    ) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  if (!permission) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={cameraChrome.foreground} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <CameraPermissionView
        canAskAgain={permission.canAskAgain}
        onRequest={() => void requestPermission()}
        onClose={() => router.back()}
        onImportInstead={() => router.replace("/import")}
      />
    );
  }

  const { photos, limitReached } = session;
  const tip = cameraError
    ? i18n.t("capture.cameraUnavailable")
    : limitReached
      ? i18n.t("capture.limitReached", { max: maxImages })
      : i18n.t("capture.tips");

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        flash={flash}
        active={focused}
        onCameraReady={() => {
          setReady(true);
          setCameraError(false);
        }}
        onMountError={() => setCameraError(true)}
      />

      <SafeAreaView style={styles.overlay} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <ChromeButton
            icon="close"
            accessibilityLabel={i18n.t("common.close")}
            onPress={session.close}
          />
          <View style={styles.titleBlock}>
            <Text style={styles.title}>{i18n.t("capture.title")}</Text>
            <Text style={styles.subtitle}>
              {i18n.t("capture.pageCounter", { count: photos.length, max: maxImages })}
            </Text>
          </View>
          <ChromeButton
            icon={FLASH_ICONS[flash as keyof typeof FLASH_ICONS] ?? "flash-off"}
            accessibilityLabel={i18n.t("capture.flashMode", {
              mode: i18n.t(`capture.flash_${flash}`),
            })}
            onPress={() =>
              setFlash(
                (current) =>
                  FLASH_SEQUENCE[(FLASH_SEQUENCE.indexOf(current) + 1) % FLASH_SEQUENCE.length],
              )
            }
            disabled={facing === "front"}
          />
        </View>

        <FrameGuide />

        <View style={styles.bottom}>
          <Text style={styles.tip}>{tip}</Text>
          <CaptureThumbnailStrip photos={photos} onRemove={session.removePhoto} />
          <CaptureControls
            photoCount={photos.length}
            canCapture={ready && !cameraError && !limitReached && !session.capturing}
            capturing={session.capturing}
            onCapture={() => void session.takePhoto()}
            onFlip={() => {
              setReady(false);
              setFacing((current) => (current === "back" ? "front" : "back"));
            }}
            onReview={session.openReview}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: cameraChrome.background,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.sm,
  },
  titleBlock: {
    alignItems: "center",
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radii.full,
    backgroundColor: cameraChrome.scrim,
  },
  title: {
    ...tokens.typography.label,
    color: cameraChrome.foreground,
  },
  subtitle: {
    ...tokens.typography.caption,
    color: cameraChrome.muted,
  },
  bottom: {
    gap: tokens.spacing.lg,
    paddingBottom: tokens.spacing.lg,
  },
  tip: {
    ...tokens.typography.caption,
    color: cameraChrome.foreground,
    textAlign: "center",
    alignSelf: "center",
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    marginHorizontal: tokens.layout.screenPadding,
    borderRadius: tokens.radii.full,
    backgroundColor: cameraChrome.scrim,
    overflow: "hidden",
  },
});
