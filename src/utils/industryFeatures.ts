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

/**
 * Feature → industry matrix.
 * GENERAL orgs get everything (default, all features available).
 *
 * warranty / jobsheets / parts : ELECTRONICS, GARAGE (garage reuses jobsheets & parts)
 * tradein                      : ELECTRONICS only
 * rental                       : VEHICLE_RENTAL only
 * carwash                      : CAR_WASH only
 * garage                       : GARAGE only
 * inventory (products/stock)   : ELECTRONICS, CLOTHING, GARAGE, GENERAL
 * retail (POS/sales/orders)    : ELECTRONICS, CLOTHING, GENERAL
 */
export function industryAllowsFeature(
  industryType: IndustryType,
  feature: IndustryFeature
): boolean {
  if (feature === 'retail' || feature === 'tradein') return false;
  if (industryType === 'GENERAL') return true;

  switch (feature) {
    case 'jobsheets':
    case 'parts':
    case 'warranty':
      return industryType === 'ELECTRONICS' || industryType === 'GARAGE';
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
    case 'inventory':
      // Garages keep a spare-parts stock and issue it to job sheets
      return industryType === 'ELECTRONICS' || industryType === 'CLOTHING' || industryType === 'GARAGE';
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
