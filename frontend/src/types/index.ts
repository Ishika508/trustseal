// TrustSeal — shared TypeScript types

export interface HealthProfile {
  has_diabetes: boolean;
  has_high_bp: boolean;
  has_high_cholesterol: boolean;
  is_gluten_intolerant: boolean;
  is_lactose_intolerant: boolean;
  is_vegetarian: boolean;
  is_vegan: boolean;
  allergies: string[];
  dietary_goal?: string;
  age_group?: string;
}

export interface NutritionFacts {
  energy?: number;
  protein?: number;
  carbohydrates?: number;
  fat?: number;
  sugar?: number;
  sodium?: number;
  fiber?: number;
  salt?: number;
}

export interface ProductData {
  barcode?: string;
  name?: string;
  brand?: string;
  category?: string;
  image_url?: string;
  ingredients: string[];
  allergens: string[];
  nutrition_facts: NutritionFacts;
  fssai_number?: string;
  expiry_date?: string;
  manufacture_date?: string;
  nutrition_grade?: string;
  country_of_origin?: string;
  source?: string;
}

export interface TrustResult {
  trust_score: number;
  is_suspicious: boolean;
  is_expired: boolean;
  fssai_detected: boolean;
  fssai_number?: string;
  expiry_date?: string;
  trust_flags: string[];
  trust_indicators: string[];
}

export interface HealthResult {
  health_score: number;
  warnings: string[];
  positives: string[];
  recommendation: string;
}

export interface ScanResult {
  scan_id: number;
  barcode?: string;
  product: ProductData;
  ocr_extracted: Record<string, unknown>;
  trust: TrustResult;
  health: HealthResult;
  overall_score: number;
}

export interface ScanRecord {
  id: number;
  scan_type: string;
  barcode?: string;
  product_name?: string;
  brand?: string;
  trust_score: number;
  health_score: number;
  is_suspicious: boolean;
  is_expired: boolean;
  fssai_detected: boolean;
  health_warnings: string[];
  scanned_at: string;
}

export interface FreshnessResult {
  produce_type: string;
  freshness_score: number;
  freshness_label: string;
  recommendation: string;
  ripeness: string;
  color_analysis?: Record<string, number>;
  surface_analysis?: Record<string, unknown>;
  shape_analysis?: Record<string, unknown>;
}

export type ScanStep =
  | "idle"
  | "barcode"
  | "back"
  | "ingredients"
  | "nutrition"
  | "expiry"
  | "processing"
  | "done";

export type ScanCategory = "grocery" | "produce";
export type Theme = "light" | "dark";
