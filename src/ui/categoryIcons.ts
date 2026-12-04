import type Ionicons from '@expo/vector-icons/Ionicons';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Keyed by the fixed ids of DEFAULT_CATEGORIES; nothing about icons is stored in Firestore.
const ICONS: Record<string, IconName> = {
  food: 'restaurant-outline',
  groceries: 'cart-outline',
  travel: 'airplane-outline',
  shopping: 'bag-handle-outline',
  home: 'home-outline',
  bills: 'receipt-outline',
  health: 'medkit-outline',
  other: 'ellipsis-horizontal-circle-outline',
};

export function categoryIcon(id: string): IconName {
  return Object.hasOwn(ICONS, id) ? ICONS[id] : 'pricetag-outline';
}
