/** Bağlıyken senden bir şey bekleyenler, bağlantı yokken telefonda bekleyen fotoğraflar başa gelir. İçlerinde eskiden yeniye. */
export const queueOrder = <T extends { at: string; ready: boolean }>(list: T[], away: boolean): T[] =>
  [...list].sort((a, b) => (Number(b.ready) - Number(a.ready)) * (away ? -1 : 1) || a.at.localeCompare(b.at));
