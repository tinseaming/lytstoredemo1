# LYT Store — Phone, Watch & Accessories Shop (React + Vite)

A storefront and admin dashboard built with **React 18**, **React Router**, and **Vite**, ready to deploy to Vercel or any static host.

## Run locally
```bash
npm install
npm run dev
```

## Build for production
```bash
npm run build
npm run preview
```

## Demo accounts
| Role     | Email               | Password |
|----------|---------------------|----------|
| Admin    | admin@lytstore.com  | admin123 |
| Customer | sokha@example.com   | demo123  |

## Features
- **Storefront:** home carousel, category tiles (Phones, Watches, AirPods, AirTags, Accessories, Repair), product filters (search, brand, price, storage/size, in-stock, deals) and sorting with URL sync, product detail page with interactive 3D front/back phone view, cart drawer and cart page, checkout with **Contact via Telegram (`@lytstore`)** payment flow and pre-filled Telegram order links, printable invoice with delivery timeline, customer orders (with cancel), repair service booking, login/register, and contact page.
- **Admin dashboard:** KPIs, 14-day revenue chart, order-status donut, product CRUD (type, condition, storage/size options, colours, specs, photo upload), live inventory stock adjuster, order management + CSV export, customers, reports, and contact/repair messages inbox.
- **Design:** clean solid dark background with subtle grid & dots pattern (plus light theme toggle).

## Project structure
- `index.html` — Vite entry HTML
- `src/main.jsx` & `src/App.jsx` — React entry & router
- `src/styles.css` — clean dark grid theme & responsive styles
- `src/lib/data.js` — store config, constants, and sample catalog/orders
- `src/lib/db.js` — reactive `localStorage` data layer (`useDB()`, automatic migration)
- `src/lib/util.js` — formatting, validation, and SHA-256 helpers
- `src/components/` — layout, cart drawer, product cards, procedural SVG art, icons, modals/toasts
- `src/pages/` — storefront pages
- `src/admin/` — admin dashboard, charts, and product form modal
