/** `Hareket` ekranındaki süreler, milisaniye. */
export const TIME = { loader: 1800, loaderStep: 60, drop: 700, light: 600, lightStep: 70, lightWait: 150, line: 340, wait: 1100, waitStep: 110, wave: 1600, option: 120 } as const;

/** Beş yuvarlağın T'deki yeri: sütun ve satır. Sonuncusu markadaki farklı renkli olan. */
export const SPOTS = [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]] as const;
/** Yuvarlağın T'deki yerinden dağınık hâline uzaklığı: hepsi ortadaki satıra yan yana dizilir. */
export const scatterOf = (i: number): [number, number] => [i - 1 - SPOTS[i]![0], 1 - SPOTS[i]![1]];
export const waveDelay = (row: number, column: number) => row * 160 + column * 80;
/** Dolu yuvarlaklar sayfa açılınca sırayla yanar; uzun listede bekleme bir saniyeyi geçmez. */
export const lightDelay = (i: number) => Math.min(i, 12) * TIME.lightStep + TIME.lightWait;
