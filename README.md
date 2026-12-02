# Expense Tracker — 2026 (v2.0)

Personal finance ledger & executive dashboard in **Google Sheets** (v1.1) paired with a **Telegram Bot** quick-entry & summary companion (v2.0) powered by **Netlify Functions**, **Netlify Blobs**, and **Gemini 3.8 Flash**.

## Documentation
- **[Setup & Deployment Guide](docs/SETUP_GUIDE.md)** — End-to-end setup for Telegram Bot, Gemini API, Google Cloud Service Account, and Netlify
- **[Bot Architecture](docs/BOT_ARCHITECTURE.md)** — Technical architecture, formula-safe Sheets contract, and UX flows
- **[Product Requirements (PRD)](docs/PRD.md)** — v1.0–v2.0 scope, functional requirements, and acceptance criteria
- **[Concept & Roadmap](docs/CONCEPT.md)** — High-level system architecture and version roadmap
- **[Google Sheets Schema](docs/SHEET_SCHEMA.md)** — Tab inventory, cell ranges, and formula specification

## Quick Commands

```powershell
npm install          # Install dependencies
npm run typecheck    # TypeScript check
npm test             # Run unit tests
npm run webhook:set  # Register Telegram webhook + slash commands (drops pending updates)
npm run webhook:info # Inspect Telegram webhook status
npm run webhook:delete # Pause the bot (unregister webhook)
```
