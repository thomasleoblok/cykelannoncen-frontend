/**
 * Bike Condition Enum
 * CRITICAL: These values MUST match the backend range validation (1-5)
 * Backend path: cykelannoncen-api/Models/Bike.cs
 */
export enum BikeCondition {
  VeryWorn = 1,      // Meget slidt
  WellUsed = 2,      // Velbrugt
  GoodCondition = 3, // God stand
  AlmostNew = 4,     // Næsten ubrugt
  BrandNew = 5       // Fabriksny
}

/**
 * Display names for bike condition (Danish)
 */
export const BikeConditionLabels: Record<BikeCondition, string> = {
  [BikeCondition.VeryWorn]: 'Meget slidt',
  [BikeCondition.WellUsed]: 'Velbrugt',
  [BikeCondition.GoodCondition]: 'God stand',
  [BikeCondition.AlmostNew]: 'Næsten ubrugt',
  [BikeCondition.BrandNew]: 'Fabriksny'
};

