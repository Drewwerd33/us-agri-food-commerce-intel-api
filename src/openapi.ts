export function buildOpenApiSpec(origin: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'US Agri, Food Safety & Commerce Intel API',
      version: '1.0.0',
      description:
        'Zero-key REST & Streamable HTTP MCP API for openFDA food recalls, food & dietary supplement adverse events, animal & veterinary adverse events, Open Food Facts barcode nutrition, and ECB FX reference rates.',
    },
    servers: [{ url: origin }],
    paths: {
      '/health': { get: { summary: 'Service health check', responses: { '200': { description: 'OK' } } } },
      '/v1/fda/food-recalls': {
        get: {
          summary: 'Search openFDA Food Enforcement / Recalls',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Keyword in product description, reason, or recalling firm' },
            { name: 'state', in: 'query', schema: { type: 'string' }, description: '2-letter US state code (e.g. CA, FL, TX)' },
            { name: 'classification', in: 'query', schema: { type: 'string', enum: ['Class I', 'Class II', 'Class III'] } },
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['Ongoing', 'Completed', 'Terminated'] } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } },
          ],
          responses: { '200': { description: 'Food recall records' } },
        },
      },
      '/v1/fda/food-events': {
        get: {
          summary: 'Search openFDA CAERS Food & Supplement Adverse Events',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Product brand or industry keyword' },
            { name: 'reaction', in: 'query', schema: { type: 'string' }, description: 'Adverse reaction keyword' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } },
          ],
          responses: { '200': { description: 'Food adverse event records' } },
        },
      },
      '/v1/fda/animal-vet-events': {
        get: {
          summary: 'Search openFDA Animal & Veterinary Adverse Events',
          parameters: [
            { name: 'species', in: 'query', schema: { type: 'string' }, description: 'Species (e.g. Dog, Cat, Cattle, Horse)' },
            { name: 'drug', in: 'query', schema: { type: 'string' }, description: 'Drug brand name or active ingredient' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } },
          ],
          responses: { '200': { description: 'Animal & veterinary adverse event records' } },
        },
      },
      '/v1/food/barcode': {
        get: {
          summary: 'Lookup nutrition, ingredients & Nutri-Score by UPC/EAN barcode (Open Food Facts)',
          parameters: [
            { name: 'barcode', in: 'query', required: false, schema: { type: 'string', default: '0049000006346' }, description: '8-14 digit UPC/EAN barcode' },
          ],
          responses: { '200': { description: 'Barcode nutrition record' } },
        },
      },
      '/v1/fx/rates': {
        get: {
          summary: 'Get latest or historical ECB Foreign Exchange Rates & convert amounts (Frankfurter)',
          parameters: [
            { name: 'base', in: 'query', schema: { type: 'string', default: 'USD' }, description: '3-letter ISO 4217 base currency' },
            { name: 'symbols', in: 'query', schema: { type: 'string', default: 'EUR,GBP,JPY,CAD,MXN' }, description: 'Comma-separated target currencies' },
            { name: 'amount', in: 'query', schema: { type: 'number', default: 1 }, description: 'Amount to convert' },
            { name: 'date', in: 'query', schema: { type: 'string' }, description: 'Optional YYYY-MM-DD historical date' },
          ],
          responses: { '200': { description: 'FX rate record' } },
        },
      },
    },
  };
}
