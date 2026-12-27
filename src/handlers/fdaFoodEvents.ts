import { ApiError, FdaFoodEventRecord, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export async function searchFdaFoodEvents(params: {
  query?: string;
  reaction?: string;
  limit?: number | string;
}): Promise<HandlerResult<FdaFoodEventRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const terms: string[] = [];
  if (params.query) {
    const q = params.query.replace(/"/g, '').trim();
    terms.push(`(products.name_brand:"${q}"+OR+products.industry_name:"${q}")`);
  }
  if (params.reaction) {
    const r = params.reaction.replace(/"/g, '').trim();
    terms.push(`reactions:"${r}"`);
  }
  const searchPart = terms.length > 0 ? `search=${terms.join('+AND+')}&` : '';
  const url = `https://api.fda.gov/food/event.json?${searchPart}sort=date_created:desc&limit=${limit}`;

  try {
    const res = await fetchWithRetry(url, {}, { accept: 'application/json' });
    const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
    const rows = (json.results ?? []).map((r): FdaFoodEventRecord => {
      const products = Array.isArray(r.products)
        ? (r.products as Array<Record<string, unknown>>).map((p) => ({
            nameBrand: String(p.name_brand ?? ''),
            industryName: p.industry_name ? String(p.industry_name) : null,
            role: p.role ? String(p.role) : null,
          }))
        : [];
      const consumer = (r.consumer && typeof r.consumer === 'object' ? r.consumer : {}) as Record<string, unknown>;
      return {
        reportNumber: String(r.report_number ?? ''),
        dateStarted: r.date_started ? String(r.date_started) : null,
        dateCreated: r.date_created ? String(r.date_created) : null,
        products,
        reactions: Array.isArray(r.reactions) ? r.reactions.map(String) : [],
        outcomes: Array.isArray(r.outcomes) ? r.outcomes.map(String) : [],
        consumerAge: consumer.age ? `${consumer.age} ${consumer.age_unit ?? ''}`.trim() : null,
        consumerGender: consumer.gender ? String(consumer.gender) : null,
      };
    });
    return { source: 'openFDA CAERS Food & Supplement Adverse Events', data: rows };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { source: 'openFDA CAERS Food & Supplement Adverse Events', data: [], note: 'No matching food adverse event records found.' };
    }
    throw err;
  }
}
