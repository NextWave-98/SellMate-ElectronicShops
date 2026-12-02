import { LEGACY_REGION, resolveRegionalSettings, type RegionalSettings } from './regional';
let region: RegionalSettings = LEGACY_REGION;
/** Set by the tenant boundary before rendering its screens. No persistence or
 * inference from the viewer's device; logout explicitly restores legacy defaults. */
export function configureClientRegion(next?: Partial<RegionalSettings> | null) { region = resolveRegionalSettings(next); }
export const getClientRegion = () => region;
export const getCurrencyCode = () => region.baseCurrency;
