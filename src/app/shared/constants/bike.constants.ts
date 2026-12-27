import { BikeType, BikeTypeLabels } from '../enums/bike-type.enum';
import { BikeCondition, BikeConditionLabels } from '../enums/condition.enum';
import { FrameMaterial, FrameMaterialLabels } from '../enums/frame-material.enum';

/**
 * Bike Type Options for dropdowns
 * Usage: *ngFor="let option of BIKE_TYPE_OPTIONS"
 */
export interface BikeTypeOption {
  value: BikeType;
  label: string;
}

export const BIKE_TYPE_OPTIONS: BikeTypeOption[] = [
  { value: BikeType.Race, label: BikeTypeLabels[BikeType.Race] },
  { value: BikeType.Gravel, label: BikeTypeLabels[BikeType.Gravel] },
  { value: BikeType.MTB, label: BikeTypeLabels[BikeType.MTB] },
  { value: BikeType.El, label: BikeTypeLabels[BikeType.El] },
  { value: BikeType.Hybrid, label: BikeTypeLabels[BikeType.Hybrid] },
  { value: BikeType.City, label: BikeTypeLabels[BikeType.City] },
  { value: BikeType.Children, label: BikeTypeLabels[BikeType.Children] }
];

/**
 * Bike Condition Options for dropdowns
 * Usage: *ngFor="let option of BIKE_CONDITION_OPTIONS"
 */
export interface BikeConditionOption {
  value: BikeCondition;
  label: string;
}

export const BIKE_CONDITION_OPTIONS: BikeConditionOption[] = [
  { value: BikeCondition.VeryWorn, label: BikeConditionLabels[BikeCondition.VeryWorn] },
  { value: BikeCondition.WellUsed, label: BikeConditionLabels[BikeCondition.WellUsed] },
  { value: BikeCondition.GoodCondition, label: BikeConditionLabels[BikeCondition.GoodCondition] },
  { value: BikeCondition.AlmostNew, label: BikeConditionLabels[BikeCondition.AlmostNew] },
  { value: BikeCondition.BrandNew, label: BikeConditionLabels[BikeCondition.BrandNew] }
];

/**
 * Bike Frame Material Options for dropdowns
 */
export interface FrameMaterialOption {
  value: FrameMaterial;
  label: string;
}

export const BIKE_FRAME_MATERIAL_OPTIONS: FrameMaterialOption[] = [
  { value: FrameMaterial.Carbon, label: FrameMaterialLabels[FrameMaterial.Carbon] },
  { value: FrameMaterial.Aluminum, label: FrameMaterialLabels[FrameMaterial.Aluminum] },
  { value: FrameMaterial.Steel, label: FrameMaterialLabels[FrameMaterial.Steel] },
  { value: FrameMaterial.Titanium, label: FrameMaterialLabels[FrameMaterial.Titanium] },
  { value: FrameMaterial.Other, label: FrameMaterialLabels[FrameMaterial.Other] }
];

/**
 * Year range for bike year validation
 */
export const BIKE_YEAR_MIN = 1900;
export const BIKE_YEAR_MAX = new Date().getFullYear();

/**
 * Description length constraints
 */
export const BIKE_DESCRIPTION_MIN_LENGTH = 20;
export const BIKE_DESCRIPTION_MAX_LENGTH = 500;

/**
 * Color Options for visual dropdown
 */
export interface ColorOption {
  value: string;
  label: string;
  hex: string;
}

export const BIKE_COLOR_OPTIONS: ColorOption[] = [
  { value: 'Sort', label: 'Sort', hex: '#000000' },
  { value: 'Hvid', label: 'Hvid', hex: '#FFFFFF' },
  { value: 'Rød', label: 'Rød', hex: '#E53935' },
  { value: 'Blå', label: 'Blå', hex: '#1E88E5' },
  { value: 'Grøn', label: 'Grøn', hex: '#43A047' },
  { value: 'Gul', label: 'Gul', hex: '#FDD835' },
  { value: 'Sølv', label: 'Sølv', hex: '#BDBDBD' },
  { value: 'Grå', label: 'Grå', hex: '#757575' },
  { value: 'Orange', label: 'Orange', hex: '#FB8C00' },
  { value: 'Lilla', label: 'Lilla', hex: '#8E24AA' },
  { value: 'Anden', label: 'Anden farve', hex: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }
];
