import { searchFdaFoodRecalls } from './handlers/fdaFoodRecalls';
import { searchFdaFoodEvents } from './handlers/fdaFoodEvents';
import { searchFdaAnimalVetEvents } from './handlers/fdaAnimalVetEvents';
import { lookupFoodBarcode } from './handlers/openFoodFacts';
import { getFxRates } from './handlers/frankfurterFx';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'search_fda_food_recalls',
    description: 'Search official openFDA food recalls and enforcement reports by keyword, state, classification, or status.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword in product description, reason for recall, or firm name' },
        state: { type: 'string', description: '2-letter US state code (e.g. CA, FL, TX)' },
        classification: { type: 'string', enum: ['Class I', 'Class II', 'Class III'] },
        status: { type: 'string', enum: ['Ongoing', 'Completed', 'Terminated'] },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
    },
  },
  {
    name: 'search_fda_food_events',
    description: 'Search openFDA CAERS food, beverage, and dietary supplement adverse event reports.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Brand name or food industry keyword' },
        reaction: { type: 'string', description: 'Adverse reaction keyword' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
    },
  },
  {
    name: 'search_fda_animal_vet_events',
    description: 'Search openFDA Animal & Veterinary adverse event reports for livestock, pets, and veterinary drugs.',
    inputSchema: {
      type: 'object',
      properties: {
        species: { type: 'string', description: 'Animal species (e.g. Dog, Cat, Cattle, Horse)' },
        drug: { type: 'string', description: 'Drug brand name or active ingredient' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
    },
  },
  {
    name: 'lookup_food_barcode',
    description: 'Lookup packaged food nutrition facts, ingredients, allergens, and Nutri-Score by UPC/EAN barcode via Open Food Facts.',
    inputSchema: {
      type: 'object',
      properties: {
        barcode: { type: 'string', default: '0049000006346', description: '8-14 digit UPC/EAN barcode' },
      },
    },
  },
  {
    name: 'get_fx_rates',
    description: 'Get latest or historical European Central Bank foreign exchange rates and convert currency amounts via Frankfurter.',
    inputSchema: {
      type: 'object',
      properties: {
        base: { type: 'string', default: 'USD', description: '3-letter ISO 4217 base currency' },
        symbols: { type: 'string', default: 'EUR,GBP,JPY,CAD,MXN', description: 'Comma-separated target currencies' },
        amount: { type: 'number', default: 1, description: 'Amount to convert' },
        date: { type: 'string', description: 'Optional YYYY-MM-DD historical date' },
      },
    },
  },
];

export function buildServerCard(origin: string) {
  return {
    serverInfo: {
      name: 'us-agri-food-commerce-intel-api',
      title: 'US Agri, Food Safety & Commerce Intel API',
      version: '1.0.0',
      description: 'Live openFDA food recalls, food/supplement adverse events, animal & veterinary events, Open Food Facts barcode nutrition, and ECB FX rates via REST & MCP.',
    },
    transport: { type: 'streamable-http', endpoint: `${origin}/mcp` },
    capabilities: { tools: {} },
    tools: MCP_TOOLS,
  };
}

function sArg(args: Record<string, unknown>, k: string): string | undefined {
  const v = args[k];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
}
function nArg(args: Record<string, unknown>, k: string): number | undefined {
  const v = args[k];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

async function executeTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case 'search_fda_food_recalls':
      return searchFdaFoodRecalls({
        query: sArg(args, 'query') ?? sArg(args, 'q'),
        state: sArg(args, 'state'),
        classification: sArg(args, 'classification'),
        status: sArg(args, 'status'),
        limit: nArg(args, 'limit'),
      });
    case 'search_fda_food_events':
      return searchFdaFoodEvents({
        query: sArg(args, 'query') ?? sArg(args, 'q'),
        reaction: sArg(args, 'reaction'),
        limit: nArg(args, 'limit'),
      });
    case 'search_fda_animal_vet_events':
      return searchFdaAnimalVetEvents({
        species: sArg(args, 'species'),
        drug: sArg(args, 'drug'),
        limit: nArg(args, 'limit'),
      });
    case 'lookup_food_barcode':
      return lookupFoodBarcode({ barcode: sArg(args, 'barcode') });
    case 'get_fx_rates':
      return getFxRates({
        base: sArg(args, 'base'),
        symbols: sArg(args, 'symbols'),
        amount: nArg(args, 'amount'),
        date: sArg(args, 'date'),
      });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleMcpRequest(request: Request, origin: string, corsHeaders: Record<string, string>): Promise<Response> {
  if (request.method === 'GET') {
    return new Response(
      JSON.stringify({
        ok: true,
        protocol: 'mcp-streamable-http',
        serverInfo: buildServerCard(origin).serverInfo,
        endpoint: `${origin}/mcp`,
        tools: MCP_TOOLS.map((t) => t.name),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders } },
    );
  }
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
  let body: { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
      { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  }

  // A JSON body of `null`, an array, or a primitive parses fine but is not a JSON-RPC request object.
  // Reject it with -32600 instead of dereferencing it (which threw and surfaced as a Cloudflare 1101 / HTTP 500).
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request: body must be a single JSON-RPC request object' } }),
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders } },
    );
  }
  const id = body.id ?? null;
  const method = body.method ?? '';
  const reply = (result: unknown) =>
    new Response(JSON.stringify({ jsonrpc: '2.0', id, result }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders },
    });
  const rpcError = (code: number, message: string) =>
    new Response(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders },
    });

  if (method === 'initialize') {
    return reply({
      protocolVersion: '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: { name: 'us-agri-food-commerce-intel-api', version: '1.0.0' },
    });
  }
  if (method === 'notifications/initialized') return new Response(null, { status: 202, headers: corsHeaders });
  if (method === 'ping') return reply({});
  if (method === 'tools/list') return reply({ tools: MCP_TOOLS });
  if (method === 'tools/call') {
    const params = body.params ?? {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    const toolArgs = (typeof params.arguments === 'object' && params.arguments !== null
      ? params.arguments
      : {}) as Record<string, unknown>;
    try {
      const started = Date.now();
      const result = await executeTool(toolName, toolArgs);
      const payload = { ok: true, source: result.source, count: result.data.length, latencyMs: Date.now() - started, data: result.data, ...(result.note ? { note: result.note } : {}) };
      return reply({ content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }], structuredContent: payload });
    } catch (err) {
      return reply({
        isError: true,
        content: [{ type: 'text', text: `Error executing ${toolName}: ${err instanceof Error ? err.message : String(err)}` }],
      });
    }
  }
  return rpcError(-32601, `Method not found: ${method}`);
}
