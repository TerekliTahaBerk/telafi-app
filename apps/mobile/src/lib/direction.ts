import { isRtl, type Locale } from '@telafi/shared';

const RLM = '\u200F';
/** Sınav ve ders adları Latin harfli; onlarla başlayan Arapça cümle soldan sağa dizilmesin diye başına görünmez yön işareti konur. */
export const inReadingDirection = (text: string, locale: Locale) => (isRtl(locale) && /\p{Script=Arabic}/u.test(text) ? RLM + text : text);

/** Soldan sağa dillerde hizalama açıkça yazılır. Yazılmazsa iOS telefonun diline bakar ve Arapça telefonda Türkçe yazıyı sağa yaslar. */
export const textStart = (locale: Locale) => (isRtl(locale) ? null : { textAlign: 'left' as const });
