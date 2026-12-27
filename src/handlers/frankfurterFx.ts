import { ApiError, FxRateRecord, HandlerResult } from '../types';
import { fetchWithRetry } from '../utils/http';

export async function getFxRates(params: {
  base?: string;
  symbols?: string;
  amount?: number | string;
  date?: string;
}): Promise<HandlerResult<FxRateRecord>> {
  const base = (params.base ?? 'USD').toUpperCase().replace(/[^A-Z]/g, '');
  if (base.length !== 3) {
    throw new ApiError('Invalid base currency: must be a 3-letter ISO 4217 code (e.g. USD, EUR, GBP).', 400);
  }
  const amountNum = params.amount !== undefined && params.amount !== '' ? Number(params.amount) : 1;
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    throw new ApiError('Invalid amount: must be a positive number.', 400);
  }
  const datePart = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date.trim()) ? params.date.trim() : 'latest';
  const qs = new URLSearchParams({ base, amount: String(amountNum) });
  if (params.symbols) {
    const clean = params.symbols
      .split(',')
      .map((s) => s.trim().toUpperCase().replace(/[^A-Z]/g, ''))
      .filter((s) => s.length === 3 && s !== base);
    if (clean.length > 0) qs.set('symbols', clean.join(','));
  }

  const url = `https://api.frankfurter.dev/v1/${datePart}?${qs.toString()}`;
  const res = await fetchWithRetry(url, {}, { accept: 'application/json' });
  const json = (await res.json()) as { amount?: number; base?: string; date?: string; rates?: Record<string, number> };
  const record: FxRateRecord = {
    base: String(json.base ?? base),
    date: String(json.date ?? datePart),
    amount: typeof json.amount === 'number' ? json.amount : amountNum,
    rates: json.rates ?? {},
  };
  return { source: 'Frankfurter (European Central Bank FX Reference Rates)', data: [record] };
}
