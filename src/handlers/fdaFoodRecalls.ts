import { ApiError, FdaFoodRecallRecord, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export async function searchFdaFoodRecalls(params: {
  query?: string;
  state?: string;
  classification?: string;
  status?: string;
  limit?: number | string;
}): Promise<HandlerResult<FdaFoodRecallRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const terms: string[] = [];
  if (params.query) {
    const q = params.query.replace(/"/g, '').trim();
    terms.push(`(product_description:"${q}"+OR+reason_for_recall:"${q}"+OR+recalling_firm:"${q}")`);
  }
  if (params.state) {
    terms.push(`state:"${params.state.toUpperCase().replace(/[^A-Z]/g, '')}"`);
  }
  if (params.classification) {
    const cls = params.classification.replace(/"/g, '').trim();
    terms.push(`classification:"${cls}"`);
  }
  if (params.status) {
    const st = params.status.replace(/"/g, '').trim();
    terms.push(`status:"${st}"`);
  }

  const searchPart = terms.length > 0 ? `search=${terms.join('+AND+')}&` : '';
  const url = `https://api.fda.gov/food/enforcement.json?${searchPart}sort=report_date:desc&limit=${limit}`;

  try {
    const res = await fetchWithRetry(url, {}, { accept: 'application/json' });
    const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
    const rows = (json.results ?? []).map((r): FdaFoodRecallRecord => ({
      recallNumber: String(r.recall_number ?? ''),
      status: String(r.status ?? ''),
      classification: String(r.classification ?? ''),
      recallingFirm: String(r.recalling_firm ?? ''),
      city: r.city ? String(r.city) : null,
      state: r.state ? String(r.state) : null,
      country: r.country ? String(r.country) : null,
      reportDate: r.report_date ? String(r.report_date) : null,
      recallInitiationDate: r.recall_initiation_date ? String(r.recall_initiation_date) : null,
      productDescription: String(r.product_description ?? ''),
      reasonForRecall: String(r.reason_for_recall ?? ''),
      distributionPattern: r.distribution_pattern ? String(r.distribution_pattern) : null,
      voluntaryMandated: r.voluntary_mandated ? String(r.voluntary_mandated) : null,
    }));
    return { source: 'openFDA Food Enforcement', data: rows };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { source: 'openFDA Food Enforcement', data: [], note: 'No matching food recall records found.' };
    }
    throw err;
  }
}
