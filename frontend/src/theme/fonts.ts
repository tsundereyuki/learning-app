import {
  NotoSansThai_400Regular,
  NotoSansThai_500Medium,
  NotoSansThai_600SemiBold,
  NotoSansThai_700Bold,
  useFonts,
} from "@expo-google-fonts/noto-sans-thai";

export function useAppFonts() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular: require("../../assets/fonts/PlusJakartaSans-Regular.ttf"),
    PlusJakartaSans_500Medium: require("../../assets/fonts/PlusJakartaSans-Medium.ttf"),
    PlusJakartaSans_600SemiBold: require("../../assets/fonts/PlusJakartaSans-SemiBold.ttf"),
    PlusJakartaSans_700Bold: require("../../assets/fonts/PlusJakartaSans-Bold.ttf"),
    JetBrainsMono_400Regular: require("../../assets/fonts/JetBrainsMono-Regular.ttf"),
    JetBrainsMono_500Medium: require("../../assets/fonts/JetBrainsMono-Medium.ttf"),
    JetBrainsMono_600SemiBold: require("../../assets/fonts/JetBrainsMono-SemiBold.ttf"),
    JetBrainsMono_700Bold: require("../../assets/fonts/JetBrainsMono-Bold.ttf"),
    NotoSansThai_400Regular,
    NotoSansThai_500Medium,
    NotoSansThai_600SemiBold,
    NotoSansThai_700Bold,
  });

  return { fontsLoaded, fontError };
}

export const typography = {
  regular: "NotoSansThai_400Regular",
  medium: "NotoSansThai_500Medium",
  semiBold: "NotoSansThai_600SemiBold",
  bold: "NotoSansThai_700Bold",
  english: "PlusJakartaSans_400Regular",
  mono: "JetBrainsMono_400Regular",
};
