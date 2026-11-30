# TCA Garment Services — Storefront & Owner Portal

A full-stack luxury garment manufacturing and wholesale blanks e-commerce platform built with **React 18**, **TypeScript**, **Vite 6**, **Tailwind CSS v4**, and **Supabase**.

---

## Key Features

### Public Storefront

- **Editorial Product Showcase**: Cinematic hero, campaign culture sections, manifesto, manufacturing pipeline, and buying guide.
- **Interactive Catalog & Outfit Builder**: Filterable blanks catalog, detailed product pages with sizing guides, wishlist drawer, and multi-item outfit builder.
- **Cart, Checkout & Wholesale**: Persistent cart, wholesale tier pricing/discounts, Stripe-ready checkout flow, and order receipt generation (`jspdf` / `jspdf-autotable`).
- **Customer Accounts**: Supabase-backed authentication (`AuthModal`), profile dashboard (`ProfilePage`), order history, and wholesale license/VAT verification.
- **Image Optimization Proxy**: Built-in `/api/proxy` middleware in `vite.config.ts` (and `api/proxy.js` for serverless) using `sharp` to fetch, resize, and cache external storefront assets as WebP.

### Owner / Admin Portal (`#owner-portal`)

- **Strict Login Gate**: Protected behind a dual-mode authentication screen — the Admin Panel never opens without logging in first:
  - **WAY 1: Passkey** — Master Owner Passkey authentication (`tca_owner_master_passcode` in `localStorage`, defaulting to `TCA-OWNER-2026!`).
  - **WAY 2: Email + Password** — Admin email & password login with Supabase `profiles.tier === 'admin'` verification.
  - Includes a **SHOW / HIDE** password visibility toggle and active-tab session locking (`sessionStorage`).
- **6 Tactical Theme Palettes**: Instant theme switcher (`Stealth Onyx`, `Cyber Volt`, `Amber Hazard`, `Crimson Core`, `Cobalt Cryo`, `Acid Violet`) with high-contrast and grid-backdrop toggles persisted in `localStorage`.
- **Operations Console**: Product & draft management, interactive image cropping (`react-easy-crop`), customer/wholesale approval grid, order tracking, and live console telemetry logs.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React `18.3`, TypeScript, Vite `6.4`, React Router `7` |
| **Styling & Motion** | Tailwind CSS `4.1` (`@tailwindcss/vite`), Motion, Lucide React, Sonner |
| **Backend & Auth** | Supabase (`@supabase/supabase-js`), Stripe (`@stripe/stripe-js`) |
| **Utilities** | Sharp (image proxy/WebP cache), Recharts, jsPDF, React Easy Crop |

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

By default Vite runs at `http://localhost:5173/` (or `http://localhost:5174/` if `5173` is occupied).

### 3. Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite development server with the local `/api/proxy` WebP cache |
| `npm run build` | Run production build (`vite build`) and static prerendering (`node prerender.js`) |
| `npm run sync:db` | Sync master catalog data (`node scripts/sync_tca_master_database.cjs`) |

---

## Routing & Portal URLs

| Route | Destination |
|-------|-------------|
| `/` | Public Storefront |
| `/#owner-portal` (or `/owner-portal`, `/#admin`, `/admin`) | Owner / Admin Portal (Login Gate) |
| `/#owner-portal?key=<PASSKEY>` | Direct 1-Click Owner Portal Unlock |

---

## Project Structure

```text
TCA/
├── public/
│   └── _redirects                  # SPA fallback for Netlify / Cloudflare Pages
├── scripts/
│   ├── sync_tca_master_database.cjs
│   └── verify_system.cjs
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Root app, routing, auth & profile sync
│   │   ├── components/
│   │   │   ├── AdminPage.tsx       # Owner Portal, login gate, themes & ops dashboard
│   │   │   ├── AuthModal.tsx       # Storefront login & registration modal
│   │   │   ├── ProfilePage.tsx     # Customer & wholesale account dashboard
│   │   │   ├── CartPage.tsx        # Shopping cart & checkout trigger
│   │   │   ├── CheckoutModal.tsx   # Checkout & receipt generation
│   │   │   └── ...                 # Storefront sections & UI primitives
│   │   └── utils/                  # Image cropping, email & helper utilities
│   └── styles/                     # Tailwind v4 & global CSS
├── package.json
├── tsconfig.json
├── vercel.json                     # Vercel rewrites, /api/proxy & asset caching
└── vite.config.ts                  # Vite config & local WebP CORS proxy
```

---

## Deployment

- **Vercel**: Configured via `vercel.json` with `/api/proxy` serverless routing, immutable asset cache headers, and SPA fallback to `/index.html`.
- **Netlify / Cloudflare Pages**: Configured via `public/_redirects` for client-side SPA routing.
