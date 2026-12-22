export const BAR = 68;
const GAP = 16;

/** Tasarımda alttan 20. Alt çizgisi olan telefonda çubuk çizginin üstünde kalır. */
export const barBottom = (inset: number) => Math.max(inset, 20);
/** Sayfanın altında bırakılacak yer: içerik çubuğun arkasında kalmasın. */
export const barSpace = (inset: number) => barBottom(inset) + BAR + GAP;
