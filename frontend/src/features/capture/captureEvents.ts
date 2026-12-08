/**
 * The capture screen hands its photos to the review screen through router
 * params, which cannot flow back on `router.back()`. When the student retakes
 * a page on the review screen, it announces the discarded photo here so the
 * still-mounted capture screen can drop it from its own list.
 */
type Listener = (uri: string) => void;

const listeners = new Set<Listener>();

export function onCapturedPhotoDiscarded(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function discardCapturedPhoto(uri: string): void {
  for (const listener of listeners) listener(uri);
}
