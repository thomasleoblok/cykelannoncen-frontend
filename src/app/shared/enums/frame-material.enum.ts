export enum FrameMaterial {
  Aluminum = 'Aluminium',
  Carbon = 'Carbon',
  Steel = 'Stål',
  Titanium = 'Titanium',
  Other = 'Andet'
}

export const FrameMaterialLabels: Record<FrameMaterial, string> = {
  [FrameMaterial.Aluminum]: 'Aluminium',
  [FrameMaterial.Carbon]: 'Carbon',
  [FrameMaterial.Steel]: 'Stål',
  [FrameMaterial.Titanium]: 'Titanium',
  [FrameMaterial.Other]: 'Andet'
};
