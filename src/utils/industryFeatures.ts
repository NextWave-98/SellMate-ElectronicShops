import type { IndustryType } from '../context/BusinessContext';

export type IndustryFeature =
  | 'warranty'
  | 'jobsheets'
  | 'parts'
  | 'rental'
  | 'carwash'
  | 'garage'
  | 'tradein'
  | 'appointment'
  | 'towing'
  | 'accounting'
  | 'inventory' // products / stock / GRN / suppliers (garage spare parts too)
  | 'retail'; // POS / sales / orders

/** Rental/service verticals share stock, purchasing, POS and workshop tools.
 * Only dedicated vertical modules are restricted by industry. */
export function industryAllowsFeature(
  industryType: IndustryType,
  feature: IndustryFeature
): boolean {
  if (feature === 'tradein') return false;
  // Stock, purchasing and counter sales are shared operations for every vertical.
  if (['retail', 'inventory', 'parts', 'jobsheets', 'warranty'].includes(feature)) return true;
  if (industryType === 'GENERAL') return true;

  switch (feature) {
    case 'rental':
      return industryType === 'VEHICLE_RENTAL';
    case 'carwash':
      return industryType === 'CAR_WASH';
    case 'garage':
      return industryType === 'GARAGE';
    case 'appointment':
      return industryType === 'GARAGE' || industryType === 'CAR_WASH' || industryType === 'VEHICLE_RENTAL';
    case 'towing':
      return industryType === 'GARAGE' || industryType === 'VEHICLE_RENTAL';
    case 'accounting':
      return true; // available to every industry
    default:
      return true;
  }
}

export const INDUSTRY_TYPE_OPTIONS: { value: IndustryType; label: string }[] = [
  { value: 'GENERAL', label: 'Rental, Garage & Service Center' },
  { value: 'VEHICLE_RENTAL', label: 'Vehicle & Equipment Rental' },
  { value: 'GARAGE', label: 'Garage / Service Center' },
  { value: 'CAR_WASH', label: 'Car Wash / Detailing' },
];
