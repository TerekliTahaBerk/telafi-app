// Chromium içinde çalışır: şıkları sığdıkları düzene, soruları sütunlara yerleştirir. Hiçbir soru iki sütuna bölünmez.
(() => {
  const pool = document.getElementById('pool');
  const root = document.getElementById('pages');
  const shell = document.getElementById('shell');
  for (const o of pool.querySelectorAll('.opts'))
    for (const cls of ['row', 'two', 'list']) {
      o.className = `opts ${cls}`;
      const tight = cls === 'row' ? o.scrollWidth > o.clientWidth + 1 : cls === 'two' && [...o.children].some((c) => c.scrollWidth > c.clientWidth + 1);
      if (!tight) break;
    }
  let page, cols, i, used;
  const next = (wide) => {
    page = shell.content.firstElementChild.cloneNode(true);
    root.append(page);
    const box = page.querySelector('.cols');
    if (wide) { box.classList.add('wide'); box.lastElementChild.remove(); }
    cols = [...box.children];
    i = 0;
    used = false;
    page.querySelector('.no').textContent = page.querySelector('.no').textContent.replace('{n}', root.children.length);
  };
  const fits = () => cols[i].scrollHeight <= cols[i].clientHeight + 1;
  const place = (nodes) => {
    for (;;) {
      cols[i].append(...nodes);
      if (fits()) { used = true; return; }
      const alone = cols[i].childElementCount === nodes.length;
      for (const n of nodes) n.remove();
      if (!alone && i + 1 < cols.length) { i++; continue; }
      if (!alone) { next(false); continue; }
      // Tek sütuna sığmayan soru tam sayfa genişliğine geçer; gerekirse küçülür.
      if (!used) page.remove();
      next(true);
      cols[0].append(...nodes);
      for (let z = 1; !fits() && z > 0.45; z -= 0.05) for (const n of nodes) n.style.zoom = z;
      next(false);
      return;
    }
  };
  for (const part of ['.group', '.answers']) {
    const groups = [...pool.querySelectorAll(part)];
    if (!groups.length) continue;
    next(false);
    for (const g of groups) {
      const [head, ...items] = [...g.children];
      place([head, items[0]]);
      for (const n of items.slice(1)) place([n]);
    }
    if (!page.querySelector('.cols > * > *')) page.remove();
  }
  pool.remove();
  return root.children.length;
})();
