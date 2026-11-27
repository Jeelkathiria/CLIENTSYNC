# ClientSync — Premium SaaS Customer Onboarding & Data Migration

> **"Move data. Not complexity."**

ClientSync is a high-performance, enterprise-grade SaaS platform engineered for customer data onboarding, bulk CSV sanitization, schema validation, and multi-tenant migration pipelines.

---

## 💎 Brand Identity & Logo Concept

The **ClientSync** brand identity is anchored by an original circular C-shaped synchronization symbol:
- **Geometry & Meaning**: A continuous 300° orbital C-track with an integrated clockwise synchronization arrowhead and concentric data node, communicating continuous data flow, precision validation, and multi-system connectivity.
- **Component**: Reusable SVG React component (`ClientSyncLogo.jsx` and `ClientSyncIcon`), supporting `variant="dark"` (for cinematic dark surfaces) and `variant="light"` (for clean workspace surfaces).
- **Favicon**: Vector SVG favicon embedded in `index.html`.

### 🌌 Dark Cinematic Visual Palette (Public Landing Page at `/`)
| Token | Hex Value / CSS | Application |
|---|---|---|
| **Primary Background** | `#030907` | Deep near-black canvas with green/charcoal undertones |
| **Secondary Background** | `#07130F` | Alternating section containers and dark cards |
| **Deep Surface** | `#0B1712` | Elevated dark glass panels, dropdowns & modals |
| **Primary Teal** | `#20B8A5` | Brand accents, key indicators, active tabs |
| **Emerald Glow** | `#16D6A0` | Cinematic ambient backlights, glowing primary CTA |
| **Soft Green** | `#9BE6C0` | Secondary typography gradient highlight |
| **Primary Text** | `#FFFFFF` | Bold titles, high-contrast headline copy |
| **Secondary Text** | `#A2AEA8` | Body prose, section subtitles, descriptions |
| **Muted Text** | `#75827B` | Monospace tags, timestamps, card indices |
| **Borders** | `rgba(255,255,255,0.10)` | Precision technical hairpins and container dividers |

---

## 🌐 Public Marketing Landing Page (`/`)

The public-facing marketing experience is accessible at `/`, designed to present ClientSync to enterprise prospects, onboarding teams, and technical buyers.

### Sections & Capabilities:
1. **Sticky Glassmorphism Navbar:** Brand logo, dropdown menu for solutions, smooth scroll links (`#features`, `#how-it-works`, `#showcase`, `#pricing`, `#faq`), and quick action buttons (`Sign in` → `/app`, `Get started` → `/app`).
2. **Hero Section:**
   - Small announcement pill: *"Introducing ClientSync — Smarter Data Migration"*
   - Headline: *"Your data deserves a better way forward."* (with Teal highlight)
   - Supporting description and dual CTA buttons (`Start your first import` → `/app/import`, `Explore the platform` → smooth scroll to showcase).
   - High-fidelity **Hero Dashboard Window Mockup** replicating live pipeline status, KPI cards, and recent batch throughput.
3. **Trust & Value Strip:** 4 architectural pillars: Built for bulk data, Designed for accuracy, Automated workflows, and Clear migration visibility.
4. **The Problem Section:** Highlights the 3 biggest enterprise pain points: *Messy Data*, *Manual Mapping*, and *Uncertain Migrations*.
5. **Alternating Feature Deep-Dives:** 5 rich sections with real UI mockups:
   - **Feature 01 – Seamless CSV Import:** Client-side parsing preview & file health.
   - **Feature 02 – Intelligent Schema Mapping:** Source-to-destination field matching interface with auto-type casting.
   - **Feature 03 – Data Quality Validation:** Quality diagnostics report with health scoring.
   - **Feature 04 – Automated Migration:** Live throughput stream, batch chunks, and ETA countdown.
   - **Feature 05 – Detailed Error Reports:** Quarantine audit log table with row-level error tags and download action.
6. **How It Works:** 4-stage horizontal operational workflow (*01 Upload*, *02 Map*, *03 Validate*, *04 Migrate*) with connected lines.
7. **Product Showcase:** Large focal-point interface tour with interactive tabs (*Migration Analytics*, *Spreadsheet Preview*, *Execution Audit Logs*).
8. **Solutions & Use Cases:** 4 cards for SaaS Customer Onboarding, CRM Migration, Customer Database Cleanup, and Bulk Business Data Imports.
9. **Interactive 3D Feature Image Gallery:** Replaces pricing with a 3D perspective carousel showcasing 7 ClientSync feature panels (*CSV Import*, *Schema Mapping*, *Data Validation*, *Master Dashboard*, *Duplicate Detection*, *Migration Progress*, *Error Reports*) with drag/swipe, arrow keys, click-to-center, and auto-rotation.
10. **Three-Column Infinite Vertical Marquee Gallery:** Animated asynchronous vertical marquee with 3 masonry columns scrolling continuously upwards at different speeds (Slow 32s, Fast 19s, Medium 25s), showcasing 16 ClientSync product mockups with hover-pause and top/bottom gradient fade masks.
11. **Interactive FAQ Accordion:** 6 expandable questions answering platform architecture, formats, custom mapping, validation, and quarantine reports.
12. **Final CTA:** Midnight Navy section with high-contrast buttons inviting users to start their first migration.
13. **Multi-Column Footer:** Full brand navigation, product links, resource links, company links, and legal disclaimers.

---

## 🚀 Key Modules & Screen Implementation (Internal Dashboard at `/app`)

### 1. Overview Dashboard (`/` & `/overview`)
- **Key Metrics (KPI Cards):** Real-time statistics for **Total Imports** (142), **Records Processed** (1.48M), **Successful Records** (1.45M / 97.55%), and **Failed Records** (36.3k quarantined).
- **Migration Activity Chart:** Interactive Recharts area chart with records processed vs. clean ingested rows over time, with date range filters (**7 Days**, **30 Days**, **90 Days**).
- **Data Quality Donut Chart:** Visual breakdown of Valid (97.6%), Invalid (1.7%), and Duplicate (0.8%) records with central health indicator.
- **Recent Imports Table:** Quick-look table showing filename, upload timestamp, records count, execution status badge, and 1-click execution report inspect drawer.

### 2. New Import (`/import`)
- **Interactive Drag & Drop Upload Zone:** Drop or browse any CSV file up to 50 MB.
- **Client-Side File Parsing (No Backend Required):** Reads native browser `File` objects through the HTML5 `FileReader` API, validating row counts, column counts, and syntax health.
- **Simulated Progress Pipeline:** Micro-interaction progress bar showcasing parsing stages (*Reading byte chunks*, *Validating column headers*, *Analyzing row health*).
- **In-Memory File Preview:** Instant snippet of detected column headers and the first 3 records.
- **1-Click Enterprise Demo Loader:** Instantly loads a 20-record enterprise dataset into the preview workspace without requiring an external file.

### 3. Data Preview (`/preview`)
- **Spreadsheet-Grade Data Table:** Full tabular rendering of loaded datasets with sticky row numbers, headers, and horizontal scroll.
- **Smart Type Indicators:** Automatic type inference for each header (`TXT`, `NUM`, `EMAIL`, `DATE`).
- **Live Search & Filter:** Real-time text search across every column cell simultaneously.
- **Data Health Filter:** Quick filtering between *All Records*, *Valid Records Only*, *Warnings (Missing values)*, and *Invalid (Format errors)*.
- **Interactive Column Visibility Picker:** Toggle individual columns in and out of view dynamically.
- **Migration Execution Modal:** Confirm destination SaaS target (*HubSpot Enterprise*, *Salesforce Core*, *Stripe*, *PostgreSQL*, *Snowflake*) and synchronize clean records.

### 4. Import History (`/history`)
- **Performance Breakdown Cards:** High-level summary of Total, Completed, Processing, and Failed imports.
- **Searchable Audit Logs:** Search by filename, initiator, or target SaaS destination.
- **Slide-Over Execution Report Drawer:** Inspect detailed execution logs, duration, error breakdown, health score progress bar, and downloadable audit logs.
- **Re-run & Retry Actions:** Trigger simulated reprocessing pipeline on any historical batch.

### 5. Customers (`/customers`)
- **Unified Master Directory:** Searchable customer table with initials avatars, company affiliation, email, phone, and lifecycle badges (*Active*, *Onboarding*, *Pending Review*, *Attention Needed*).
- **Company & Status Filtering:** Filter by company organization or account tier.
- **Customer Profile Slide-Over Drawer:** Multi-tab drawer showcasing:
  - **Attributes:** ARR, contract renewal date, industry, employee size.
  - **Migration Source:** Origin CSV batch name, import timestamp, schema validation status.
  - **Audit Log:** Timestamped event stream of record ingestion and webhook dispatches.
- **Add Customer Modal:** Create customer records manually to test reactive list updates.

### 6. Settings (`/settings`)
- **Workspace Profile:** Configure workspace name, slug, vanity domain, timezone, and data retention policy.
- **User Profile & API Keys:** Administrator identity management with copyable live API tokens and instant token regeneration.
- **Migration Ingestion Rules:** Interactive toggle switches for RFC-5322 strict email validation, whitespace auto-trimming, delimiter detection strategies, and deduplication.
- **Notification Preferences:** Email digest preferences and Slack webhook dispatch settings.
- **SaaS Ecosystem Integrations:** Connect/disconnect integrations for Salesforce, HubSpot, Stripe Billing, PostgreSQL, Snowflake, and Zendesk with instant toast notifications.

---

## 🛠️ Technology Stack

- **React 18** (Modern functional components & Hooks)
- **Vite 5** (Fast ES module dev server & Rollup production bundler)
- **Tailwind CSS 3** (Custom semantic design system & typography tokens)
- **React Router 6** (SPA client-side routing & breadcrumb synchronization)
- **Lucide React** (Clean, consistent iconography)
- **Recharts** (SVG charts for time-series and donut analytics)

---

## 💻 Getting Started Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Build production bundle:**
   ```bash
   npm run build
   ```

4. **Preview production build:**
   ```bash
   npm run preview
   ```

---

## 💎 Design System & Micro-Interactions

- **No Dead Buttons:** Every button in the application is fully wired to navigation, search filtering, modals, drawers, clipboard copy, or notification toasts.
- **Notification Center:** Click the top-right bell icon to reveal an unread notification center with "Mark all read" and "Clear" actions.
- **Responsive Mobile Navigation:** Mobile hamburger menu expands a slide-over navigation drawer.
- **Toast Notifications:** Automatic feedback toast notifications for all user actions (uploading files, saving settings, connecting integrations).
