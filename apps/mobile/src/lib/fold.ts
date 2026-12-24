/** Aramada büyük harf, Türkçe harf ve şapka farkını siler. */
export const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
