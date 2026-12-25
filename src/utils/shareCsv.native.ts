import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Share } from "react-native";

/**
 * Writes the CSV to a real .csv file in the app's cache and opens the system
 * share sheet for it (Files, Mail, Drive, a spreadsheet app...). If file
 * sharing isn't available on the device, shares the CSV as plain text instead.
 */
export async function shareCsv(fileName: string, csv: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    await Share.share({ title: fileName, message: csv });
    return;
  }
  const file = new File(Paths.cache, fileName);
  try {
    file.create({ overwrite: true });
    file.write(csv);
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      UTI: "public.comma-separated-values-text",
      dialogTitle: "Export trips",
    });
  } finally {
    // The share sheet has the data by now; don't leave trip history in the cache.
    try {
      if (file.exists) file.delete();
    } catch {
      // Cache is cleared by the OS eventually anyway.
    }
  }
}
