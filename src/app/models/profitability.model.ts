/** One building's raw sums for the chosen period. Everything else (net, margin, occupancy) is derived in the page. */
export interface BuildingProfit {
  buildingId: string;
  name: string;
  type: string;
  units: number;
  occupied: number;
  /** Rent raised for dues in the period */
  raised: number;
  /** Payments received in the period */
  collected: number;
  /** Bills dated in the period */
  expenses: number;
  /** Balance of every due, all months */
  pending: number;
  /** Monthly rent of vacant units */
  vacantRent: number;
}
