import { isRtl, type Locale } from '@telafi/shared';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const FONT = "Figtree, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const attrs = (l: Locale) => `lang="${l}" dir="${isRtl(l) ? 'rtl' : 'ltr'}"`;
/** Mail adresi sağdan sola metinde bozulmasın. */
export const ltr = (s: string) => `<bdi dir="ltr">${esc(s)}</bdi>`;

/** Tarayıcıda açılan sayfalar: veli onayı, süresi dolmuş bağlantı. */
export const page = (locale: Locale, title: string, body: string) => `<!doctype html>
<html ${attrs(locale)}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · Telafi</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#16204A;font:17px/1.55 ${FONT}}
main{max-width:560px;margin:0 auto;padding:40px 20px 56px}h1{font-size:34px;line-height:1.1;letter-spacing:-.02em;margin:0 0 16px}
p{margin:0 0 16px}.m{color:#5A648A;font-size:15px}ul{list-style:none;margin:24px 0;padding:0;border-top:1px solid #D5DBEA}li{padding:14px 0;border-bottom:1px solid #D5DBEA}
button{width:100%;min-height:56px;border:0;border-radius:28px;background:#2743D6;color:#fff;font:700 17px ${FONT};cursor:pointer}
button.r{background:#fff;color:#B51F3D;border:1px solid #D3284A}button.s{background:#fff;color:#2743D6}
label{display:flex;gap:12px;align-items:flex-start;margin:0 0 16px}input{width:24px;height:24px;flex:none;margin:1px 0 0}
form{margin:0 0 24px}hr{border:0;border-top:1px solid #D5DBEA;margin:32px 0}a{color:#2743D6}:focus-visible{outline:3px solid #FFE55A;outline-offset:2px}
</style></head><body><main>${body}</main></body></html>`;

const P = 'margin:0 0 20px;font-size:17px;line-height:1.55';
export const mailP = (html: string) => `<p style="${P}">${html}</p>`;
export const mailNote = (html: string) => `<p style="margin:24px 0 0;font-size:14px;line-height:1.5;color:#5A648A">${html}</p>`;
export const mailButton = (href: string, label: string) =>
  `<p style="margin:0 0 20px"><a href="${esc(href)}" style="display:inline-block;padding:17px 36px;border-radius:28px;background:#2743D6;color:#ffffff;font-size:17px;font-weight:700;text-decoration:none">${esc(label)}</a></p>`;
export const mailHtml = (locale: Locale, title: string, body: string) => `<!doctype html>
<html ${attrs(locale)}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;background:#ffffff;color:#16204A;font-family:${FONT}"><div ${attrs(locale)} style="max-width:600px;margin:0 auto;padding:40px 32px 32px">
<h1 style="margin:0 0 22px;font-size:34px;line-height:1.1;letter-spacing:-0.02em">${esc(title)}</h1>${body}</div></body></html>`;
