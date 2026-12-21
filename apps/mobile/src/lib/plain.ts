import { plainText } from '@telafi/shared';

/** Formülü düz yazıya çevirir; tek parçalı pay ve payda parantezsiz yazılır: (1)/(3) yerine 1/3. */
export const plain = (text: string) => plainText(text).replace(/\(([\p{L}\p{N}]+)\)\/\(([\p{L}\p{N}]+)\)/gu, '$1/$2');
