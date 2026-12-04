import Ionicons from '@expo/vector-icons/Ionicons';
import { DEFAULT_CATEGORIES } from '../../domain/documents';
import { categoryIcon } from '../categoryIcons';

test.each(DEFAULT_CATEGORIES.map((c) => c.id))('default category %s has a real Ionicons glyph', (id) => {
  const name = categoryIcon(id);
  expect(name).not.toBe('pricetag-outline');
  expect(Ionicons.glyphMap).toHaveProperty(name);
});

test('the defaults all look different', () => {
  expect(new Set(DEFAULT_CATEGORIES.map((c) => categoryIcon(c.id))).size).toBe(DEFAULT_CATEGORIES.length);
});

test.each(['x1y2', '', 'Food'])('category %j gets the generic tag', (id) => {
  expect(categoryIcon(id)).toBe('pricetag-outline');
  expect(Ionicons.glyphMap).toHaveProperty('pricetag-outline');
});
