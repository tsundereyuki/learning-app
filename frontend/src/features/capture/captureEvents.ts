/**
 * The capture screen hands its photos to the review screen through router
 * params, which cannot flow back on `router.back()`. The review screen reports
 * here when the student retakes a page (so the still-mounted capture screen
 * drops it) and when the photos were uploaded (so the session starts empty).
 */
type DiscardListener = (uri: string) => void;
type FinishListener = () => void;

const discardListeners = new Set<DiscardListener>();
const finishListeners = new Set<FinishListener>();

export function onCapturedPhotoDiscarded(listener: DiscardListener): () => void {
  discardListeners.add(listener);
  return () => {
    discardListeners.delete(listener);
  };
}

export function discardCapturedPhoto(uri: string): void {
  for (const listener of discardListeners) listener(uri);
}

export function onCaptureSessionFinished(listener: FinishListener): () => void {
  finishListeners.add(listener);
  return () => {
    finishListeners.delete(listener);
  };
}

export function finishCaptureSession(): void {
  for (const listener of finishListeners) listener();
}
