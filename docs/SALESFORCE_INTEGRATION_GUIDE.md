# ClientSync — Salesforce Dynamic Schema Discovery & Integration (Phase 3D)

## Overview

ClientSync Phase 3D transforms our CRM onboarding platform from static, predefined templates to **dynamic, real-time metadata discovery** connected directly to any live Salesforce organization (Developer Edition, Production, or Sandbox).

When a customer connects their Salesforce account via OAuth 2.0, ClientSync dynamically queries their organization's metadata to discover:
- Standard objects (`Account`, `Contact`, `Lead`, `Opportunity`, etc.)
- Custom objects (`Custom_Customer__c`, `Project__c`, etc.)
- Standard & custom fields (`*__c`)
- Field labels vs exact API names
- ClientSync unified data types (`String`, `Integer`, `Decimal`, `Boolean`, `Date`, `Email`, `Phone`, `URL`)
- Strict Salesforce required-field calculation (`createable && !nillable && !defaultedOnCreate && !calculated`)
- Picklist values and length/numeric constraints

The discovered schemas feed directly into ClientSync's **Phase 3A Schema Mapping Engine**, **Phase 3B Data Transformation Engine**, and **Phase 3C Destination Schema Validation Engine**.

---

## 1. Architecture & Security Safeguards

### A. OAuth 2.0 Authorization Code Flow
- **Confidential Client**: The OAuth token exchange happens exclusively on the Node.js backend. Client secrets are never shipped to or accessible from browser code.
- **CSRF State Protection**: State parameters are signed with an HMAC-SHA256 signature and timestamped (`generateOAuthState` / `verifyOAuthState`). Any tampered or expired callback is immediately rejected.
- **Environment Support**: Supports both Salesforce Production/Developer Edition (`https://login.salesforce.com`) and Sandboxes (`https://test.salesforce.com`).

### B. AES-256-GCM Token Encryption at Rest
- Access tokens and refresh tokens are encrypted using **AES-256-GCM** with unique 96-bit initialization vectors (IVs) and 128-bit authentication tags before persistence in the PostgreSQL `SalesforceConnection` table.
- Raw plaintext tokens are never stored, never logged in server audit trails, and never returned in API responses to the frontend.

### C. Multi-Tenant Workspace Isolation
- Every connection and discovered schema is strictly scoped by `workspaceId`. Workspace A cannot view, query, or mutate Workspace B's connection or discovered objects.

---

## 2. Salesforce Connected App Setup Guide

To connect a live Salesforce Developer Edition or Sandbox organization:

### Step 1: Create a Connected App in Salesforce
1. Log in to your Salesforce org as an Administrator.
2. Go to **Setup** $\rightarrow$ **App Manager** $\rightarrow$ click **New Connected App**.
3. Fill in the Basic Information:
   - **Connected App Name**: `ClientSync CRM Ingestion`
   - **API Name**: `ClientSync_CRM_Ingestion`
   - **Contact Email**: your administrator email.
4. Enable OAuth Settings:
   - Check **Enable OAuth Settings**.
   - **Callback URL**: `http://localhost:5000/api/integrations/salesforce/callback` (or your production backend domain).
   - **Selected OAuth Scopes**:
     - `Manage user data via APIs (api)`
     - `Perform requests at any time (refresh_token, offline_access)`
     - `Access unique user identifiers (openid)`
   - Uncheck **Require Proof Key for Code Exchange (PKCE)** if using client secret exchange, or leave default.
   - Check **Require Secret for Web Server Flow**.
5. Click **Save** and wait 5–10 minutes for Salesforce DNS replication.

### Step 2: Retrieve Credentials
1. Under your new Connected App, click **Manage Consumer Details**.
2. Complete identity verification (email OTP).
3. Copy:
   - **Consumer Key** (Client ID)
   - **Consumer Secret** (Client Secret)

---

## 3. Environment Variables Configuration

In `backend/.env`:

```env
# Salesforce Integration (Phase 3D)
SALESFORCE_CLIENT_ID="your_salesforce_consumer_key"
SALESFORCE_CLIENT_SECRET="your_salesforce_consumer_secret"
SALESFORCE_REDIRECT_URI="http://localhost:5000/api/integrations/salesforce/callback"
SALESFORCE_LOGIN_URL="https://login.salesforce.com"
SALESFORCE_SANDBOX_LOGIN_URL="https://test.salesforce.com"
SALESFORCE_API_VERSION="v59.0"
SALESFORCE_ENCRYPTION_KEY="0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
```

> [!NOTE]
> The `SALESFORCE_ENCRYPTION_KEY` must be a 64-character hexadecimal string (32 bytes). In production, keep this key backed up in your secret management system (e.g. AWS Secrets Manager, Google Cloud Secret Manager).

---

## 4. End-to-End Migration Flow with Live Salesforce

```mermaid
flowchart TD
    A["1. Upload Source CSV"] --> B["2. Source Schema Detection"]
    B --> C["3. Connect Salesforce Org (OAuth 2.0)"]
    C --> D["4. Discover Standard & Custom Objects"]
    D --> E["5. Inspect & Sync Object Describe"]
    E --> F["6. Auto-Map Fields (Normalizing __c)"]
    F --> G["7. Configure & Execute Transformations"]
    G --> H["8. Destination Validation (Picklists, Length, Required)"]
    H --> I["9. Export Migration-Ready CSV & Audit Report"]
```

### 1. Connecting from Schema Mapping or Settings
- In **Schema Mapping** (`/app/mapping`), click **"Connect Salesforce"** in the top action bar or destination selector.
- In **Settings** (`/app/settings`), navigate to the **Integrations** tab and click **"Connect Salesforce"** or **"Manage / Discover"**.

### 2. Live Object Discovery
- The modal displays all standard objects (`Account`, `Contact`, `Lead`, `Opportunity`, etc.) and custom objects (`*__c`).
- Users can filter by **All**, **Standard Only**, or **Custom Only**, and search by object name or label.
- Users can click **"Demo Mode"** at any time to test the discovery and inspection workflow without configuring an external Salesforce app.

### 3. Field Describe Inspection & Synchronization
- Clicking on an object displays all its fields with labels, API names, types, required flags, and interactive picklist pills.
- Clicking **"Map This Object"** immediately sets the active destination schema to this live Salesforce schema and initiates automatic alias matching.

### 4. Custom Field Normalization (`__c`)
- The ClientSync mapping engine strips `__c` suffixes during normalization:
  - Source CSV column `loyalty_tier` $\rightarrow$ automatically matches `Loyalty_Tier__c` with **High confidence**.
  - Source CSV column `mobile_no` $\rightarrow$ automatically matches `Mobile_Phone__c` with **High confidence**.

### 5. Validation Against Picklists & Constraints
- In **Phase 3C Final Validation** (`/app/validation`), records are validated directly against the discovered picklist options and string length constraints.
- Invalid picklist entries (e.g. `"Diamond"` when allowed options are `Bronze, Silver, Gold, Platinum`) are flagged with `INVALID_PICKLIST_OPTION` errors, preventing corrupted CRM imports.

---

## 5. Automated Test Suite

Run the full automated test suite anytime with:

```bash
# Backend test suite (Health, Auth, Schemas, Transformations, Salesforce Phase 3D)
cd backend
npm test

# Frontend unit tests
cd ..
node src/utils/validation.test.js
node --test src/utils/transformationEngine.test.js
node --test src/utils/destinationValidation.test.js

# Production bundle build
npm run build
```
