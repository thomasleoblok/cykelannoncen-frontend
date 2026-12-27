/**
 * Ad Status Enum - matches backend AdStatus enum
 * CRITICAL: These values MUST match the backend enum exactly
 * Backend path: cykelannoncen-api/Models/Ad.cs
 */
export enum AdStatus {
  Active = 0,
  Inactive = 1,
  Sold = 2
}

/**
 * Display names for ad status (Danish)
 */
export const AdStatusLabels: Record<AdStatus, string> = {
  [AdStatus.Active]: 'Aktiv',
  [AdStatus.Inactive]: 'Inaktiv',
  [AdStatus.Sold]: 'Solgt'
};

