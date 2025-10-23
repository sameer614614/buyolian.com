# Buyolian Storefront

Buyolian is a Node.js + Express prototype for a boutique fragrance shop inspired by Scents N Stories.  
It ships a customer-facing experience, a file-backed admin console, and static assets ready for deployment on a single VPS.

## Current Feature Set
- Responsive storefront with home, collections, product detail, cart preview, contact, policies, and order confirmation views.
- Landing content managed via editable JSON (announcement bar, hero, testimonials, FAQs, policies).
- Catalogue management: create, edit, feature, archive, and delete products with image gallery support.
- Auxiliary admin tools for banners, categories, marketing content, store settings, orders log, and stock history.
- File-based persistence under `data/` so changes made in the admin UI are saved without a database.
- Error handling views for 404 and 500 responses plus method override support for RESTful forms.

## Tech Stack
- **Runtime:** Node.js 18+, Express, method-override.
- **Templating & Styling:** EJS views, Bootstrap 5, and custom CSS in `public/css/main.css`.
- **State Storage:** Writable JSON files in `data/`.
- **Tooling:** Nodemon for development, PM2 or systemd recommended for production.

## Installation & Scripts
```bash
npm install          # Install dependencies
npm run dev          # Start nodemon dev server on http://localhost:3000
npm start            # Run production server (no auto-restart)
```

Set `PORT` if you need a non-default port. Run `NODE_ENV=production npm start` when deploying.

## Directory Overview
```
data/
  banners.json         Marketing banners shown on the storefront hero
  categories.json      Product categories and ordering
  orders.json          Lightweight order log captured from the admin
  products.json        Primary catalogue persisted by admin actions
  settings.json        Store contact info, hours, and social links
  site-content.json    Copy for homepage sections and policy content
  stock-history.json   Manual stock adjustments history
public/
  css/, js/, images/   Compiled styles, scripts, and static assets
src/
  server.js            Express app, routes, and data helpers
  views/               Storefront, admin, partial, and policy EJS templates
```

All files inside `data/` must remain writable by the Node process so that admin edits are saved.

## Admin Console
- Access via `/admin` (no authentication yet, so protect it behind a VPN, IP allow list, or temporary credentials).
- Modules: products, categories, banners, content, settings, orders, and stock history.
- Uses standard HTML forms with `_method` override to support PUT/DELETE routes.

## Deployment Quick Reference
1. Copy the project to your server, install dependencies with `npm install --production`, and keep `data/` writable.
2. Run the app under a process manager (`pm2 start src/server.js --name buyolian` or an equivalent systemd unit).
3. Reverse-proxy with Nginx so `buyolian.com` hits the root app and `admin.buyolian.com` maps to the `/admin` section.
4. Secure traffic with HTTPS (Certbot) and monitor logs with `pm2 logs` or `journalctl`.

## Roadmap
- Replace JSON persistence with a managed database (PostgreSQL, Firestore, etc.).
- Add authentication and authorization for the admin panel.
- Implement real checkout, payments, and customer accounts.
- Improve SEO with static generation/SSR and structured data.
