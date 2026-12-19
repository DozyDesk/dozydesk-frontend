export interface Agreement {
  id: number;
  rate_per_bed: number;
  beds: number;
  monthly_charge: number;
  terms: string;
  accepted_at: string | null;
}
