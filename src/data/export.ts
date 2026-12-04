import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { todayLocal } from '../domain/dates';

export async function shareCsv(csv: string): Promise<void> {
  const file = new File(Paths.cache, `azayn-${todayLocal(new Date())}.csv`);
  file.create({ overwrite: true });
  file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export expenses' });
}
