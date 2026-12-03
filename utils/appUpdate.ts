import { Linking, NativeModules, Platform } from "react-native";
import RNFS from "react-native-fs";

// In-app update: download the release APK and hand it to the system installer.
// The native side (android/app/src/main/java/.../ApkInstallerModule.kt) shares
// the cached file through a FileProvider, which Android requires on API 24+.

const APK_NAME = "netprime-update.apk";

/** ratio is 0..1; 0 when the server doesn't send a content length. */
export type DownloadProgress = (ratio: number) => void;

async function installApk(path: string): Promise<boolean> {
  const installer = NativeModules.ApkInstaller;
  if (!installer?.installApk) return false;
  await installer.installApk(path);
  return true;
}

/**
 * Downloads `apkUrl` and opens the Android package installer.
 * Falls back to the browser download when the native module isn't available.
 */
export async function downloadAndInstallApk(
  apkUrl: string,
  onProgress?: DownloadProgress,
): Promise<void> {
  if (Platform.OS !== "android") {
    await Linking.openURL(apkUrl);
    return;
  }

  const path = `${RNFS.CachesDirectoryPath}/${APK_NAME}`;
  try {
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  } catch {
    // A stale file we can't remove is fine; the download overwrites it.
  }

  const { promise } = RNFS.downloadFile({
    fromUrl: apkUrl,
    toFile: path,
    headers: { Accept: "application/octet-stream" },
    progress: (r) => {
      if (!onProgress) return;
      const total = r.contentLength > 0 ? r.contentLength : 0;
      onProgress(total > 0 ? Math.min(r.bytesWritten / total, 1) : 0);
    },
  });

  const result = await promise;
  if (result.statusCode && (result.statusCode < 200 || result.statusCode >= 300)) {
    throw new Error(`Download failed (${result.statusCode})`);
  }

  const installed = await installApk(path);
  if (!installed) {
    // No native installer (web or a build without the module): let the browser do it.
    await Linking.openURL(apkUrl);
  }
}
