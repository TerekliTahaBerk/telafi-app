/** İmajın içindeki Chromium ve yazı tipleriyle örnek kitapçık basar: `node scripts/pdf-dene.ts`. */
import { writeFile } from 'node:fs/promises';
import { LOCALES } from '@telafi/shared';
import { bookletHtml, renderPdf } from '../src/booklet.ts';
import { renderMath } from '../src/latex.ts';

const text = 'Bir top kumaşın önce $\\frac{1}{3}$ ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?';
const options = ['24', '30', '36', '42', '48'].map((t, i) => ({ letter: 'ABCDE'[i] as 'A', text: t }));
const question = { topicId: 'tyt-matematik-problemler', text, options, math: renderMath([text]), correct: 'C', mode: 'text' as const, image: null };
for (const locale of LOCALES) {
  const { pdf, pages } = await renderPdf(await bookletHtml({ locale, questions: Array.from({ length: 12 }, () => question), answerKey: true, workSpace: true }));
  if (pages < 2 || pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error(`${locale}: PDF bozuk`);
  if (process.argv[2]) await writeFile(`${process.argv[2]}/kitapcik-${locale}.pdf`, pdf);
  console.log(locale, `${pages} sayfa`, `${Math.round(pdf.length / 1024)} KB`);
}
