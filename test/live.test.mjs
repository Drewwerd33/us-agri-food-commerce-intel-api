import assert from 'node:assert/strict';

const BASE_URL = (process.env.BASE_URL || 'https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev').replace(/\/$/, '');

async function run() {
  console.log(`Testing ${BASE_URL}`);
  let passed = 0;

  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.endpoints.length, 5);
  passed++; console.log('PASS: Health (v1.0.0, 5 endpoints)');

  const docsRes = await fetch(`${BASE_URL}/docs`);
  assert.equal(docsRes.status, 200);
  const docsHtml = await docsRes.text();
  assert.ok(docsHtml.includes('Try It Live Explorer'));
  assert.ok(docsHtml.includes('Connect via MCP'));
  passed++; console.log('PASS: /docs Try It Live + MCP copy');

  const oaRes = await fetch(`${BASE_URL}/openapi.json`);
  assert.equal(oaRes.status, 200);
  assert.equal((await oaRes.json()).openapi, '3.1.0');
  passed++; console.log('PASS: OpenAPI 3.1.0');

  const cardRes = await fetch(`${BASE_URL}/.well-known/mcp/server-card.json`);
  assert.equal(cardRes.status, 200);
  assert.equal((await cardRes.json()).tools.length, 5);
  passed++; console.log('PASS: /.well-known/mcp/server-card.json (5 tools)');

  const initRes = await fetch(`${BASE_URL}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
  });
  assert.equal(initRes.status, 200);
  assert.equal((await initRes.json()).result.serverInfo.name, 'us-agri-food-commerce-intel-api');
  passed++; console.log('PASS: MCP initialize');

  const listRes = await fetch(`${BASE_URL}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
  });
  assert.equal(listRes.status, 200);
  assert.equal((await listRes.json()).result.tools.length, 5);
  passed++; console.log('PASS: MCP tools/list (5 tools)');

  const restCases = [
    ['/v1/fda/food-recalls?status=Ongoing&limit=2', (j) => j.ok && j.count >= 1 && Boolean(j.data[0].recallNumber)],
    ['/v1/fda/food-events?limit=2', (j) => j.ok && j.count >= 1 && Boolean(j.data[0].reportNumber)],
    ['/v1/fda/animal-vet-events?species=Dog&limit=2', (j) => j.ok && j.count >= 1 && Boolean(j.data[0].reportId)],
    ['/v1/food/barcode?barcode=0049000006346', (j) => j.ok && j.count === 1 && Boolean(j.data[0].productName)],
    ['/v1/fx/rates?base=USD&symbols=EUR,GBP&amount=100', (j) => j.ok && j.count === 1 && typeof j.data[0].rates.EUR === 'number'],
  ];

  for (const [path, check] of restCases) {
    const r = await fetch(`${BASE_URL}${path}`);
    assert.equal(r.status, 200, `Expected 200 for ${path}, got ${r.status}`);
    const j = await r.json();
    assert.ok(check(j), `Validation failed for ${path}: ${JSON.stringify(j).slice(0, 200)}`);
    passed++; console.log(`PASS: REST ${path}`);
  }

  const mcpCallCases = [
    ['lookup_food_barcode', { barcode: '0049000006346' }],
    ['get_fx_rates', { base: 'USD', symbols: 'EUR,GBP', amount: 10 }],
  ];
  for (const [name, args] of mcpCallCases) {
    const r = await fetch(`${BASE_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name, arguments: args } }),
    });
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.ok(!j.result?.isError && j.result?.structuredContent?.ok === true, `MCP call failed for ${name}`);
    passed++; console.log(`PASS: MCP tools/call ${name}`);
  }

  console.log(`ALL ${passed} CHECKS PASSED!`);
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
