/** Sayıların okunuşuna göre gelen iyelik eki: 8’i, 6’sı, 9’u, 14’ü. */
const ONES = ['ı', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'];
const TENS = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'];

function possessive(n: number): string {
  if (n % 10) return ONES[n % 10]!;
  if (n % 100) return TENS[(n / 10) % 10]!;
  if (n === 0) return ONES[0]!;
  if (n % 1000) return 'ü';
  return 'i';
}

/** "8’i işlem hatası" */
export const ofThem = (n: number) => `${n}’${possessive(n)}`;
/** "14’ünü kullandın" */
export const ofThemObject = (n: number) => {
  const suffix = possessive(n);
  return `${n}’${suffix}n${suffix.at(-1)}`;
};

/** "21’inde çalıştın" */
export const inThem = (n: number) => {
  const suffix = possessive(n);
  return `${n}’${suffix}nd${'ıu'.includes(suffix.at(-1)!) ? 'a' : 'e'}`;
};

const MONTHS_LOCATIVE = [
  'Ocak’ta', 'Şubat’ta', 'Mart’ta', 'Nisan’da', 'Mayıs’ta', 'Haziran’da',
  'Temmuz’da', 'Ağustos’ta', 'Eylül’de', 'Ekim’de', 'Kasım’da', 'Aralık’ta',
];
/** "2027-01-01" -> "1 Ocak’ta" */
export const onDate = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS_LOCATIVE[Number(day.slice(5, 7)) - 1]}`;

const HOUR_LOCATIVE = ['da', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da', 'da'];
/** "19.30’da", "07.00’de": buçuklar "otuz" diye okunur, tam saatler son sayının ekini alır. */
export function atTime(hour: number, minute: number): string {
  const suffix = minute ? 'da' : hour === 20 ? 'de' : HOUR_LOCATIVE[hour <= 10 ? hour : hour % 10]!;
  return `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')}’${suffix}`;
}
