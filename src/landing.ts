export function renderLandingHtml(origin: string): string {
  const presets = [
    { label: 'FDA Food Recalls (Ongoing)', path: '/v1/fda/food-recalls?status=Ongoing&limit=5' },
    { label: 'FDA Food Adverse Events', path: '/v1/fda/food-events?limit=5' },
    { label: 'FDA Animal & Vet Events (Dog)', path: '/v1/fda/animal-vet-events?species=Dog&limit=5' },
    { label: 'Open Food Facts Barcode (Coca-Cola)', path: '/v1/food/barcode?barcode=0049000006346' },
    { label: 'ECB FX Rates (100 USD)', path: '/v1/fx/rates?base=USD&symbols=EUR,GBP,JPY,CAD,MXN&amount=100' },
  ];
  const mcpSnippet = JSON.stringify(
    { mcpServers: { 'us-agri-food-commerce-intel': { type: 'http', url: `${origin}/mcp` } } },
    null,
    2,
  );
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>US Agri, Food Safety &amp; Commerce Intel API</title>
  <style>
    :root { --bg:#090d16; --card:#111827; --border:#1f2937; --ink:#f8fafc; --muted:#94a3b8; --accent:#22c55e; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); line-height:1.55; }
    .wrap { max-width:960px; margin:0 auto; padding:36px 20px 64px; }
    h1 { margin:0 0 8px; font-size:2rem; }
    .sub { color:var(--muted); margin:0 0 24px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:20px; margin-bottom:20px; }
    .row { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px; }
    select, input, button { background:#0b1220; color:var(--ink); border:1px solid var(--border); border-radius:8px; padding:9px 12px; font-size:0.95rem; }
    input { flex:1; min-width:240px; }
    button { background:var(--accent); color:#052e16; font-weight:700; border:none; cursor:pointer; }
    pre { background:#060a12; border:1px solid var(--border); border-radius:8px; padding:14px; overflow:auto; max-height:420px; font-size:0.85rem; }
    a { color:#38bdf8; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>US Agri, Food Safety &amp; Commerce Intel API</h1>
    <p class="sub">Zero-key Cloudflare Workers REST &amp; Streamable HTTP MCP API — openFDA Food Recalls, Food Adverse Events, Animal &amp; Vet Events, Open Food Facts Barcodes, and ECB FX Rates.</p>
    <div class="card">
      <h2>Try It Live Explorer</h2>
      <div class="row">
        <select id="preset">${presets.map((p) => `<option value="${p.path}">${p.label}</option>`).join('')}</select>
        <input id="path" value="${presets[0].path}" />
        <button id="run">Run</button>
      </div>
      <pre id="out">Click Run to query a live endpoint...</pre>
    </div>
    <div class="card">
      <h2>Connect via MCP</h2>
      <pre>${mcpSnippet}</pre>
      <p><a href="${origin}/openapi.json">OpenAPI 3.1 Spec</a> &middot; <a href="${origin}/.well-known/mcp/server-card.json">MCP Server Card</a> &middot; <a href="${origin}/health">Health</a> &middot; <a href="https://intel-hub.usb2bintel.workers.dev/">US Intel API Hub</a></p>
    </div>
  </div>
  <script>
    const preset = document.getElementById('preset');
    const pathEl = document.getElementById('path');
    const out = document.getElementById('out');
    preset.addEventListener('change', () => { pathEl.value = preset.value; });
    async function run() {
      out.textContent = 'Loading ' + pathEl.value + '...';
      try {
        const res = await fetch(pathEl.value);
        const txt = await res.text();
        try { out.textContent = JSON.stringify(JSON.parse(txt), null, 2); } catch { out.textContent = txt; }
      } catch (e) { out.textContent = 'Error: ' + e; }
    }
    document.getElementById('run').addEventListener('click', run);
  </script>
</body>
</html>`;
}
