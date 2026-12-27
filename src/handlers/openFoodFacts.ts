import { ApiError, HandlerResult, OpenFoodFactsRecord } from '../types';
import { fetchWithRetry } from '../utils/http';

function numOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export async function lookupFoodBarcode(params: {
  barcode?: string;
}): Promise<HandlerResult<OpenFoodFactsRecord>> {
  const code = (params.barcode ?? '0049000006346').replace(/[^0-9]/g, '');
  if (code.length < 8 || code.length > 14) {
    throw new ApiError('Invalid barcode: provide an 8-14 digit UPC/EAN barcode (e.g. 0049000006346).', 400);
  }
  const fields = 'code,product_name,brands,quantity,categories,nutriscore_grade,nova_group,ecoscore_grade,ingredients_text,allergens,nutriments,image_front_url';
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`;
  const res = await fetchWithRetry(url, {}, {
    userAgent: 'USAgriFoodCommerceIntelAPI/1.0 (https://intel-hub.usb2bintel.workers.dev)',
    accept: 'application/json',
  });
  const json = (await res.json()) as { status?: number; code?: string; product?: Record<string, unknown> };
  if (json.status !== 1 || !json.product) {
    return { source: 'Open Food Facts', data: [], note: `Barcode ${code} not found in Open Food Facts.` };
  }
  const p = json.product;
  const n = (p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {}) as Record<string, unknown>;
  const record: OpenFoodFactsRecord = {
    barcode: String(json.code ?? code),
    productName: p.product_name ? String(p.product_name) : null,
    brands: p.brands ? String(p.brands) : null,
    quantity: p.quantity ? String(p.quantity) : null,
    categories: p.categories ? String(p.categories) : null,
    nutriscoreGrade: p.nutriscore_grade ? String(p.nutriscore_grade) : null,
    novaGroup: numOrNull(p.nova_group),
    ecoscoreGrade: p.ecoscore_grade ? String(p.ecoscore_grade) : null,
    ingredientsText: p.ingredients_text ? String(p.ingredients_text) : null,
    allergens: p.allergens ? String(p.allergens) : null,
    nutrimentsPer100g: {
      energyKcal: numOrNull(n['energy-kcal_100g'] ?? n['energy-kcal']),
      fatG: numOrNull(n['fat_100g']),
      saturatedFatG: numOrNull(n['saturated-fat_100g']),
      carbohydratesG: numOrNull(n['carbohydrates_100g']),
      sugarsG: numOrNull(n['sugars_100g']),
      fiberG: numOrNull(n['fiber_100g']),
      proteinsG: numOrNull(n['proteins_100g']),
      saltG: numOrNull(n['salt_100g']),
      sodiumG: numOrNull(n['sodium_100g']),
    },
    imageUrl: p.image_front_url ? String(p.image_front_url) : null,
  };
  return { source: 'Open Food Facts', data: [record] };
}
