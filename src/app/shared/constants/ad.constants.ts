import { AdType, AdTypeLabels } from '../enums/ad-type.enum';

/**
 * Ad Type Configuration
 * All pricing and feature information centralized here
 */
export interface AdTypeConfig {
  type: AdType;
  key: string;           // Frontend key (for forms)
  label: string;         // Display name (Danish)
  description: string;   // Description for UI
  price: number;         // Regular price
  salePrice: number;     // Discounted price
  maxImages: number;     // Maximum images allowed
  durationDays: number;  // Days the ad is visible
  isFeatured: boolean;   // Shows on frontpage
  hasHighlight: boolean; // Has colored highlight badge
}

