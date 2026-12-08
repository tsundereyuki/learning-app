import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";

import { type CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Image, Linking, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { styles } from "./CaptureScreen.styles";
import { onCapturedPhotoDiscarded } from "./captureEvents";

const MAX_IMAGES = 10;

export default function CaptureScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraType, setCameraType] = useState<CameraType>("back");
  const [photos, setPhotos] = useState<string[]>([]);
  const cameraRef = useRef<CameraView>(null);
  const capturingRef = useRef(false);

  useEffect(() => {
    if (permission === null) void requestPermission();
  }, [permission, requestPermission]);

  // Photos retaken on the review screen are removed here as well.
  useEffect(
    () =>
      onCapturedPhotoDiscarded((uri) => setPhotos((prev) => prev.filter((photo) => photo !== uri))),
    [],
  );

  const handleTakePhoto = useCallback(async () => {
    // Ignore taps while a capture is still running so rapid taps cannot exceed the limit.
    if (!cameraRef.current || capturingRef.current || photos.length >= MAX_IMAGES) return;
    capturingRef.current = true;
    haptics.medium();
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        base64: false,
        exif: false,
      });
      if (photo?.uri) {
        setPhotos((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, photo.uri]));
      }
    } catch {
      Alert.alert(i18n.t("common.error"), i18n.t("common.error"));
    } finally {
      capturingRef.current = false;
    }
  }, [photos.length]);

  const handleDeletePhoto = useCallback((index: number) => {
    haptics.light();
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleReview = useCallback(() => {
    if (photos.length === 0) return;
    router.push({ pathname: "/capture-review", params: { photos: JSON.stringify(photos) } });
  }, [photos]);

  const handleClose = useCallback(() => {
    if (photos.length > 0) {
      Alert.alert(
        i18n.t("common.cancel"),
        i18n.t("capture.reviewAction", { count: photos.length }),
        [
          { text: i18n.t("common.cancel"), style: "cancel" },
          { text: i18n.t("common.delete"), onPress: () => router.back(), style: "destructive" },
        ],
      );
    } else {
      router.back();
    }
  }, [photos.length]);

  // Permission status is still loading.
  if (!permission) return <View style={styles.permissionContainer} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionTitle}>{i18n.t("capture.cameraDeniedTitle")}</Text>
        <Text style={styles.permissionText}>{i18n.t("capture.cameraDeniedDesc")}</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={() => Linking.openSettings()}>
          <Text style={styles.permissionButtonText}>{i18n.t("capture.openSettings")}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 16 }} onPress={() => requestPermission()}>
          <Text style={{ color: "#5B5BD6", fontSize: 16, fontWeight: "600" }}>
            {i18n.t("common.retry")}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <CameraView ref={cameraRef} style={styles.preview} facing={cameraType} flash="off" />
      <View style={styles.overlay}>
        {/* Frame guide */}
        <View style={styles.frameGuide}>
          <View style={[styles.frameCorner, styles.cornerTL]} />
          <View style={[styles.frameCorner, styles.cornerTR]} />
          <View style={[styles.frameCorner, styles.cornerBL]} />
          <View style={[styles.frameCorner, styles.cornerBR]} />
        </View>

        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            accessibilityLabel={i18n.t("common.close")}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{i18n.t("capture.title")}</Text>
          <TouchableOpacity
            style={styles.flipButton}
            onPress={() => setCameraType((type) => (type === "back" ? "front" : "back"))}
            accessibilityLabel={i18n.t("capture.flipCamera")}
          >
            <Text style={styles.closeButtonText}>⇄</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom bar */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.reviewButton, photos.length > 0 && styles.reviewButtonActive]}
            onPress={handleReview}
            disabled={photos.length === 0}
            accessibilityLabel={i18n.t("capture.reviewAction", { count: photos.length })}
          >
            <Text style={styles.reviewButtonText}>
              {i18n.t("capture.reviewAction", { count: photos.length })}
            </Text>
          </TouchableOpacity>

          <View style={styles.shutterWrapper}>
            <TouchableOpacity
              style={styles.shutterButton}
              onPress={handleTakePhoto}
              disabled={photos.length >= MAX_IMAGES}
              activeOpacity={0.8}
              accessibilityLabel={i18n.t("capture.takePhoto")}
            >
              <View style={styles.shutterInner} />
            </TouchableOpacity>
            <Text style={styles.tipsText}>{i18n.t("capture.tips")}</Text>
          </View>

          <View style={{ width: 44 }} />
        </View>

        {/* Thumbnail strip */}
        {photos.length > 0 && (
          <View
            style={{ position: "absolute", bottom: 140, left: 0, right: 0, paddingHorizontal: 20 }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.thumbnailStrip}
            >
              {photos.map((uri, index) => (
                <View key={uri} style={styles.thumbnail}>
                  <Image source={{ uri }} style={styles.thumbnailImage} />
                  <TouchableOpacity
                    style={styles.thumbnailDelete}
                    onPress={() => handleDeletePhoto(index)}
                    accessibilityLabel={i18n.t("common.delete")}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 12 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <Text style={[styles.pageCount, { textAlign: "center", marginTop: 8 }]}>
              {i18n.t("capture.pageCount", { count: photos.length })}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
