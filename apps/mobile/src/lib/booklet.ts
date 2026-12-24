import { PDF_LINK_DAYS, type PdfJob } from '@telafi/shared';

export type Booklet = Pick<PdfJob, 'id' | 'count' | 'createdAt'>;
/** Dosyanın sunucuda kesin durduğu son an. */
export const bookletEnds = (b: Pick<Booklet, 'createdAt'>) => new Date(Date.parse(b.createdAt) + PDF_LINK_DAYS * 86_400_000);
/** Son istenen kitapçık; dosyası sunucudan silindiyse yoktur. */
export const keptBooklet = (b: Booklet | null, now: Date) => (b && now < bookletEnds(b) ? b : null);
