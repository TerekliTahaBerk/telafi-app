import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { API_URL, ApiFail, authHeaders } from './api';
import { onSignOut } from './session';

const folder = () => new Directory(Paths.cache, 'indirilen');

async function download(url: string, name: string, headers?: Record<string, string>) {
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true });
  const target = new File(dir, name);
  if (target.exists) target.delete();
  return File.downloadFileAsync(url, target, { headers }).catch(() => { throw new ApiFail('offline'); });
}

export async function exportMyData() {
  const file = await download(`${API_URL}/v1/me/export`, 'telafi-verilerim.zip', authHeaders());
  await shareAsync(file.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive' });
  file.delete();
}

/** `url` kısa ömürlüdür; her açılışta sunucudan yenisi istenir. */
export async function openPdf(url: string) {
  const file = await download(url, 'telafi-kitapcigi.pdf');
  if (await file.canPreview()) await file.preview();
  else await shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}

onSignOut(() => {
  const dir = folder();
  if (dir.exists) dir.delete();
});
