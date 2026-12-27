/**
 * Bike Type Enum - matches backend BikeType enum
 * CRITICAL: These values MUST match the backend enum exactly
 * Backend path: cykelannoncen-api/Models/BikeType.cs
 */
export enum BikeType {
  Race = 0,
  Gravel = 1,
  MTB = 2,
  El = 3,
  Hybrid = 4,
  City = 5,
  Children = 6
}

/**
 * Display names for bike types (Danish)
 */
export const BikeTypeLabels: Record<BikeType, string> = {
  [BikeType.Race]: 'Race',
  [BikeType.Gravel]: 'Gravel',
  [BikeType.MTB]: 'MTB',
  [BikeType.El]: 'El-cykel',
  [BikeType.Hybrid]: 'Hybrid',
  [BikeType.City]: 'Bycykel',
  [BikeType.Children]: 'Børnecykel'
};

/**
 * Convert string to BikeType enum
 */
export function parseBikeType(value: string): BikeType | undefined {
  const mapping: Record<string, BikeType> = {
    'Race': BikeType.Race,
    'Gravel': BikeType.Gravel,
    'MTB': BikeType.MTB,
    'El': BikeType.El,
    'Hybrid': BikeType.Hybrid,
    'City': BikeType.City,
    'Børnecykel': BikeType.Children
  };
  return mapping[value];
}

