import fr from '../locales/fr.json';
import en from '../locales/en.json';

describe('i18n locales synchronization', () => {
  function getDeepKeys(obj: Record<string, unknown>, prefix = ''): string[] {
    return Object.keys(obj).flatMap((key) => {
      const val = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
        return getDeepKeys(val as Record<string, unknown>, newKey);
      }
      return [newKey];
    });
  }

  it('contient exactement le même jeu de clés pour le français et pour l anglais', () => {
    const frKeys = getDeepKeys(fr).sort();
    const enKeys = getDeepKeys(en).sort();

    expect(frKeys).toEqual(enKeys);
    expect(frKeys.length).toBeGreaterThan(0);
  });
});
