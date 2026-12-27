/**
 * Ad Type Enum - matches backend AdType enum
 * CRITICAL: These values MUST match the backend enum exactly
 * Backend path: cykelannoncen-api/Models/Ad.cs
 */
export enum AdType {
  Basic = 0,    // 3 images, 30 days, standard visibility
  Quick = 1,    // 4 images, 14 days, high visibility boost
  Premium = 2   // 5 images, 60 days, top priority, featured
}

/**
 * Display names for ad types (Danish)
 */
export const AdTypeLabels: Record<AdType, string> = {
  [AdType.Basic]: 'Standard annonce',
  [AdType.Quick]: 'Hurtigt salg',
  [AdType.Premium]: 'Premium'
};

/**
 * Convert string to AdType enum
 */
export function parseAdType(value: string): AdType {
  const mapping: Record<string, AdType> = {
    'Basic': AdType.Basic,
    'Quick': AdType.Quick,
    'Premium': AdType.Premium,
    'standard': AdType.Basic,
    'quickSale': AdType.Quick,
    'premium': AdType.Premium
  };
  return mapping[value] ?? AdType.Basic;
}

