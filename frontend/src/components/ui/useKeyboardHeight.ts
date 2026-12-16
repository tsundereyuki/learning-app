import { useEffect, useState } from "react";
import { Keyboard, type KeyboardEvent, Platform } from "react-native";

/**
 * Height of the software keyboard (0 when hidden). Used where a
 * KeyboardAvoidingView does not work, e.g. inside a transparent Modal.
 */
export function useKeyboardHeight(enabled = true): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = (event: KeyboardEvent) => setHeight(event.endCoordinates?.height ?? 0);
    const onHide = () => setHeight(0);
    const subs = [Keyboard.addListener(showEvent, onShow), Keyboard.addListener(hideEvent, onHide)];
    return () => {
      // Some test and web environments return no subscription object.
      for (const sub of subs) sub?.remove?.();
    };
  }, [enabled]);

  return enabled ? height : 0;
}
