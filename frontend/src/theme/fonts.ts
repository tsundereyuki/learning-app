import Constants, { ExecutionEnvironment } from "expo-constants";
import { type FontSource, useFonts } from "expo-font";
import { Platform } from "react-native";

/**
 * Installed builds embed every font natively through the expo-font config
 * plugin (see app.json), so nothing has to load at startup. Expo Go and the
 * web cannot embed fonts and load them from the JS bundle instead.
 */
const fontsEmbedded =
  Platform.OS !== "web" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

const runtimeFonts: Record<string, FontSource> = fontsEmbedded
  ? {}
  : {
      PlusJakartaSans_400Regular: require("../../assets/fonts/PlusJakartaSans_400Regular.ttf"),
      PlusJakartaSans_500Medium: require("../../assets/fonts/PlusJakartaSans_500Medium.ttf"),
      PlusJakartaSans_600SemiBold: require("../../assets/fonts/PlusJakartaSans_600SemiBold.ttf"),
      PlusJakartaSans_700Bold: require("../../assets/fonts/PlusJakartaSans_700Bold.ttf"),
      JetBrainsMono_400Regular: require("../../assets/fonts/JetBrainsMono_400Regular.ttf"),
      JetBrainsMono_500Medium: require("../../assets/fonts/JetBrainsMono_500Medium.ttf"),
      JetBrainsMono_600SemiBold: require("../../assets/fonts/JetBrainsMono_600SemiBold.ttf"),
      JetBrainsMono_700Bold: require("../../assets/fonts/JetBrainsMono_700Bold.ttf"),
      NotoSansThai_400Regular: require("../../assets/fonts/NotoSansThai_400Regular.ttf"),
      NotoSansThai_500Medium: require("../../assets/fonts/NotoSansThai_500Medium.ttf"),
      NotoSansThai_600SemiBold: require("../../assets/fonts/NotoSansThai_600SemiBold.ttf"),
      NotoSansThai_700Bold: require("../../assets/fonts/NotoSansThai_700Bold.ttf"),
    };

export function useAppFonts() {
  const [fontsLoaded, fontError] = useFonts(runtimeFonts);
  return { fontsLoaded: fontsEmbedded || fontsLoaded, fontError };
}
