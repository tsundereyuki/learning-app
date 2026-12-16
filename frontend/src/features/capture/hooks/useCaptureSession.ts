import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import type { CameraView } from "expo-camera";
import { router } from "expo-router";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { onCaptureSessionFinished, onCapturedPhotoDiscarded } from "../captureEvents";

/**
 * Photos taken in one capture session. The review screen reports retaken
 * pages and finished uploads through `captureEvents`, because router params
 * cannot flow back on `router.back()`.
 */
export function useCaptureSession(cameraRef: RefObject<CameraView | null>, maxPhotos: number) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [capturing, setCapturing] = useState(false);
  // A ref as well as state: rapid taps must not start two captures at once.
  const capturingRef = useRef(false);

  useEffect(
    () =>
      onCapturedPhotoDiscarded((uri) => setPhotos((prev) => prev.filter((photo) => photo !== uri))),
    [],
  );
  useEffect(() => onCaptureSessionFinished(() => setPhotos([])), []);

  const limitReached = photos.length >= maxPhotos;

  const takePhoto = useCallback(async () => {
    const camera = cameraRef.current;
    if (!camera || capturingRef.current || limitReached) return;
    capturingRef.current = true;
    setCapturing(true);
    haptics.medium();
    try {
      const photo = await camera.takePictureAsync({ quality: 0.9, base64: false, exif: false });
      if (photo?.uri) {
        setPhotos((prev) => (prev.length >= maxPhotos ? prev : [...prev, photo.uri]));
      }
    } catch {
      haptics.error();
      Alert.alert(i18n.t("capture.captureFailedTitle"), i18n.t("capture.captureFailedDesc"));
    } finally {
      capturingRef.current = false;
      setCapturing(false);
    }
  }, [cameraRef, limitReached, maxPhotos]);

  const removePhoto = useCallback((uri: string) => {
    haptics.light();
    setPhotos((prev) => prev.filter((photo) => photo !== uri));
  }, []);

  const openReview = useCallback(() => {
    if (photos.length === 0) return;
    router.push({ pathname: "/capture-review", params: { photos: JSON.stringify(photos) } });
  }, [photos]);

  const close = useCallback(() => {
    if (photos.length === 0) {
      router.back();
      return;
    }
    Alert.alert(
      i18n.t("capture.discardTitle"),
      i18n.t("capture.discardDesc", { count: photos.length }),
      [
        { text: i18n.t("capture.keepShooting"), style: "cancel" },
        { text: i18n.t("capture.discard"), style: "destructive", onPress: () => router.back() },
      ],
    );
  }, [photos.length]);

  return { photos, capturing, limitReached, takePhoto, removePhoto, openReview, close };
}
