import { Share } from "react-native";

/**
 * Opens the system share sheet with the CSV as text (save to Files, email,
 * paste into a spreadsheet...). Uses React Native's built-in Share, so no
 * extra native module is needed; it isn't a .csv file attachment.
 */
export async function shareCsv(fileName: string, csv: string): Promise<void> {
  await Share.share({ title: fileName, message: csv });
}
