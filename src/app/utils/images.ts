export function getItemThumb(itemName: string): string {
  const n = (itemName || '').toLowerCase();
  if (n.includes('coat')) return 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=100';
  if (n.includes('cargo')) return 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=100';
  if (n.includes('vest')) return 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=100';
  if (n.includes('tee')) return 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=100';
  return 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=100';
}
