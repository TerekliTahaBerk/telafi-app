import { describe, expect, it } from 'vitest';
import { page } from '../src/html.ts';
import { codeMail, guardianMail, pdfMail, summaryMail } from '../src/mail.ts';

const mails = {
  kod: codeMail('a@telafi.test', '123456').html,
  veli: guardianMail('a@telafi.test', 'b@telafi.test', 'https://telafi.test/v').html,
  kitapçık: pdfMail('a@telafi.test', { id: '1', url: 'https://telafi.test/k', count: 3, answerKey: true, topics: [{ name: 'Üçgenler', n: 2 }, { name: 'Hareket', n: 1 }] }).html,
  özet: summaryMail('a@telafi.test', { day: '2027-01-06', events: { new: 2 }, paid: 239.98, monthPaid: 239.98, active: { monthly: 2, yearly: 0, renewing: 2 } }).html,
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('karanlık temada mail', () => {
  it.each(Object.entries(mails))('%s: renk taşıyan her parçanın karanlık karşılığı vardır', (_, html) => {
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    const dark = html.match(/@media \(prefers-color-scheme:dark\)\{(.*?)\}\}/s)![1]!;
    const coloured = [...html.matchAll(/<(\w+)([^>]*style="[^"]*(?:color|background|border)[^"]*"[^>]*)>/g)];
    expect(coloured.length).toBeGreaterThan(2);
    for (const [, tag, attributes] of coloured) {
      const name = /class="(\w+)"/.exec(attributes!)?.[1];
      expect(name, `<${tag}${attributes}>`).toBeTruthy();
      expect(dark, `.${name}`).toContain(`.${name}{`);
    }
  });
  it('karanlık yazılar zeminlerinden en az 4,5 kat ayrılır', () => {
    const rule = (name: string) => new RegExp(`\\.${name}\\{([^}]*)`).exec(mails.kitapçık.split('prefers-color-scheme:dark')[1]!)![1]!;
    const value = (name: string, property: string) => new RegExp(`(?:^|;)${property}:(#[0-9A-F]{6})`, 'i').exec(rule(name))![1]!;
    for (const [text, ground] of [['g', 'g'], ['p', 'g'], ['s', 'g'], ['s', 'k'], ['d', 'd']] as const)
      expect(contrast(value(text, 'color'), value(ground, 'background')), `${text} / ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
  it('tarayıcı sayfaları da telefonun temasına uyar', () => {
    expect(page('Başlık', '')).toMatch(/color-scheme:light dark[\s\S]*prefers-color-scheme:dark/);
  });
});
