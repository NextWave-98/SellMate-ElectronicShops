// Location Types - Aligned with Backend Location System

export const LocationType = {
  WAREHOUSE: "WAREHOUSE",
  BRANCH: "BRANCH",
  STORE: "STORE",
  OUTLET: "OUTLET"
} as const;

export type LocationType = typeof LocationType[keyof typeof LocationType];

export interface Location {
  id: string;
  name: string;
  locationCode: string;
  locationType: LocationType;
  timezone?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  phone2?: string | null;
  phone3?: string | null;
  email?: string | null;
  /**
   * Branch's own receipt logo (ImageKit URL). Null/empty means bills fall back
   * to the organization's logo. Uploaded through its own endpoint, not through
   * the JSON update, so it is not part of Create/Update DTOs.
   */
  logo?: string | null;
  isActive: boolean;

  // Warehouse-specific fields
  isMainWarehouse?: boolean;
  warehouseCapacity?: number | null;

  // Metadata
  createdAt: string;
  updatedAt: string;

  // Relations
  _count?: {
    users: number;
    inventory: number;
  };
  users?: LocationUser[];
}

export interface LocationUser {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt: string;
  role: {
    id: string;
    name: string;
    description?: string | null;
  };
}

export interface LocationStats {
  location: {
    id: string;
    name: string;
    locationCode: string;
    locationType: LocationType;
  };
  stats: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalInventoryItems: number;
    totalInventoryValue: number;
    usersByRole: {
      role: string;
      count: number;
    }[];
  };
}

export interface CreateLocationDTO {
  name: string;
  /** Optional  the backend generates one when it is not supplied. */
  locationCode?: string;
  locationType: LocationType;
  timezone?: string | null;
  address?: string;
  city?: string;
  phone?: string;
  phone2?: string;
  phone3?: string;
  email?: string;
  isMainWarehouse?: boolean;
  warehouseCapacity?: number;
}

export interface UpdateLocationDTO {
  name?: string;
  timezone?: string | null;
  address?: string;
  city?: string;
  phone?: string;
  phone2?: string;
  phone3?: string;
  email?: string;
  isActive?: boolean;
  warehouseCapacity?: number;
}

export interface LocationFilters {
  type?: LocationType;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  warehouseOr?: boolean;
}

export interface LocationInventorySummary {
  location: {
    id: string;
    name: string;
    locationCode: string;
    locationType: LocationType;
  };
  summary: {
    totalProducts: number;
    totalQuantity: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}

// Backward compatibility type alias
export type Branch = Location;
export type BranchUser = LocationUser;
export type BranchStats = LocationStats;
