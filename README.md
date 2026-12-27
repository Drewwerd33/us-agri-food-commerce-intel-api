# US Agri, Food Safety & Commerce Intel API

Zero-key Cloudflare Workers REST & Streamable HTTP MCP API delivering live US food safety, veterinary/agriculture, packaged food nutrition, and global FX reference data.

- **Live Docs:** https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev/docs
- **MCP Endpoint:** https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev/mcp
- **OpenAPI 3.1:** https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev/openapi.json
- **Portfolio Hub:** https://intel-hub.usb2bintel.workers.dev/

## Endpoints & MCP Tools (5)
1. `GET /v1/fda/food-recalls` (`search_fda_food_recalls`) — openFDA Food Enforcement & Recalls
2. `GET /v1/fda/food-events` (`search_fda_food_events`) — openFDA CAERS Food & Supplement Adverse Events
3. `GET /v1/fda/animal-vet-events` (`search_fda_animal_vet_events`) — openFDA Animal & Veterinary Adverse Events
4. `GET /v1/food/barcode` (`lookup_food_barcode`) — Open Food Facts Barcode Nutrition & Nutri-Score
5. `GET /v1/fx/rates` (`get_fx_rates`) — Frankfurter ECB Foreign Exchange Rates & Converter
