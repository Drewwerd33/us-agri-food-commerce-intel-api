import { ApiError, FdaAnimalVetEventRecord, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export async function searchFdaAnimalVetEvents(params: {
  species?: string;
  drug?: string;
  limit?: number | string;
}): Promise<HandlerResult<FdaAnimalVetEventRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const terms: string[] = [];
  if (params.species) {
    const sp = params.species.replace(/"/g, '').trim();
    terms.push(`animal.species:"${sp}"`);
  }
  if (params.drug) {
    const d = params.drug.replace(/"/g, '').trim();
    terms.push(`(drug.brand_name:"${d}"+OR+drug.active_ingredients.name:"${d}")`);
  }
  const searchPart = terms.length > 0 ? `search=${terms.join('+AND+')}&` : '';
  const url = `https://api.fda.gov/animalandveterinary/event.json?${searchPart}sort=onset_date:desc&limit=${limit}`;

  try {
    const res = await fetchWithRetry(url, {}, { accept: 'application/json' });
    const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
    const rows = (json.results ?? []).map((r): FdaAnimalVetEventRecord => {
      const animal = (r.animal && typeof r.animal === 'object' ? r.animal : {}) as Record<string, unknown>;
      const breedObj = (animal.breed && typeof animal.breed === 'object' ? animal.breed : {}) as Record<string, unknown>;
      const drugs = Array.isArray(r.drug)
        ? (r.drug as Array<Record<string, unknown>>).map((d) => ({
            brandName: d.brand_name ? String(d.brand_name) : null,
            activeIngredients: Array.isArray(d.active_ingredients)
              ? (d.active_ingredients as Array<Record<string, unknown>>)
                  .map((ai) => String(ai.name ?? ''))
                  .filter(Boolean)
              : [],
            route: d.route ? String(d.route) : null,
          }))
        : [];
      const reactions = Array.isArray(r.reaction)
        ? (r.reaction as Array<Record<string, unknown>>).map((rx) => String(rx.veddra_term_name ?? '')).filter(Boolean)
        : [];
      const outcomes = Array.isArray(r.outcome)
        ? (r.outcome as Array<Record<string, unknown>>).map((o) => String(o.medical_status ?? '')).filter(Boolean)
        : [];
      return {
        reportId: String(r.unique_aer_id_number ?? r.report_id ?? ''),
        onsetDate: r.onset_date ? String(r.onset_date) : null,
        species: animal.species ? String(animal.species) : null,
        breed: breedObj.breed_component ? String(breedObj.breed_component) : null,
        treatedForAe: r.treated_for_ae ? String(r.treated_for_ae) : null,
        drugs,
        reactions,
        outcomes,
      };
    });
    return { source: 'openFDA Animal & Veterinary Adverse Events', data: rows };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { source: 'openFDA Animal & Veterinary Adverse Events', data: [], note: 'No matching animal/veterinary records found.' };
    }
    throw err;
  }
}
