export interface Env {
  AUTH_ENABLED?: string;
  APP_VERSION?: string;
  API_KEYS?: string;
  RAPIDAPI_PROXY_SECRET?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface ApiSuccessResponse<T> {
  ok: true;
  source: string;
  count: number;
  latencyMs: number;
  data: T[];
  note?: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  status: number;
}

export interface HandlerResult<T> {
  source: string;
  data: T[];
  note?: string;
}

export interface FdaFoodRecallRecord {
  recallNumber: string;
  status: string;
  classification: string;
  recallingFirm: string;
  city: string | null;
  state: string | null;
  country: string | null;
  reportDate: string | null;
  recallInitiationDate: string | null;
  productDescription: string;
  reasonForRecall: string;
  distributionPattern: string | null;
  voluntaryMandated: string | null;
}

export interface FdaFoodEventRecord {
  reportNumber: string;
  dateStarted: string | null;
  dateCreated: string | null;
  products: Array<{ nameBrand: string; industryName: string | null; role: string | null }>;
  reactions: string[];
  outcomes: string[];
  consumerAge: string | null;
  consumerGender: string | null;
}

export interface FdaAnimalVetEventRecord {
  reportId: string;
  onsetDate: string | null;
  species: string | null;
  breed: string | null;
  treatedForAe: string | null;
  drugs: Array<{ brandName: string | null; activeIngredients: string[]; route: string | null }>;
  reactions: string[];
  outcomes: string[];
}

export interface OpenFoodFactsRecord {
  barcode: string;
  productName: string | null;
  brands: string | null;
  quantity: string | null;
  categories: string | null;
  nutriscoreGrade: string | null;
  novaGroup: number | null;
  ecoscoreGrade: string | null;
  ingredientsText: string | null;
  allergens: string | null;
  nutrimentsPer100g: {
    energyKcal: number | null;
    fatG: number | null;
    saturatedFatG: number | null;
    carbohydratesG: number | null;
    sugarsG: number | null;
    fiberG: number | null;
    proteinsG: number | null;
    saltG: number | null;
    sodiumG: number | null;
  };
  imageUrl: string | null;
}

export interface FxRateRecord {
  base: string;
  date: string;
  amount: number;
  rates: Record<string, number>;
}
