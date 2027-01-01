import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions() {
  if (Platform.OS === "web") return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const request = await Notifications.requestPermissionsAsync();
  return request.granted;
}

export async function notifyReportSaved(referenceNumber: string) {
  try {
    if (!await ensureNotificationPermissions()) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: "SmartDrain report saved", body: `${referenceNumber} was confirmed by the backend.` },
      trigger: null,
    });
  } catch {
    // A local notification must never change the submission result.
  }
}
