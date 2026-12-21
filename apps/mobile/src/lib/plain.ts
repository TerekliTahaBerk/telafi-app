import { plainText } from '@telafi/shared';

const SINGLE = /^-?[\p{L}\p{N}]+$/u;

/**
 * Formülü düz yazıya çevirir. Üsler önce açılır ki kesrin içindeki süslü parantezler kesri bozmasın;
 * tek parçalı pay, payda ve üs parantezsiz yazılır: (1)/(3) yerine 1/3, ama 3^(x+1).
 */
export const plain = (text: string) =>
  plainText(text.replace(/\^\{([^{}\\°]*)\}/g, (_, v: string) => (SINGLE.test(v) ? `^${v}` : `^(${v})`)).replace(/_\{([^{}]*)\}/g, '$1'))
    .replace(/\(([\p{L}\p{N}]+)\)\/\(([\p{L}\p{N}]+)\)/gu, '$1/$2');
