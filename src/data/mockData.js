// ClientSync Default Application Data Definitions
// All static mock/demo business metrics, fake customer records, and simulated migration logs have been removed.

export const WORKSPACES = [
  { id: "ws-1", name: "Primary Workspace", plan: "Enterprise", members: 1, current: true },
];

export const INTEGRATIONS = [
  {
    id: "salesforce",
    name: "Salesforce CRM",
    category: "CRM & Sales",
    description: "Sync contacts, accounts, and opportunities bi-directionally.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#00A1E0"
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "Marketing & CRM",
    description: "Automate customer onboarding and contact list enrichment.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#FF7A59"
  },
  {
    id: "stripe",
    name: "Stripe Billing",
    category: "Payments",
    description: "Reconcile subscription customers, recurring MRR and payment methods.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#635BFF"
  },
  {
    id: "postgresql",
    name: "PostgreSQL Database",
    category: "Direct Database",
    description: "Read & write bulk records using direct SSL socket connections.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#336791"
  },
  {
    id: "snowflake",
    name: "Snowflake Warehouse",
    category: "Data Warehouse",
    description: "Stream clean customer records directly to your centralized analytics tables.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#29B5E8"
  },
  {
    id: "zendesk",
    name: "Zendesk Support",
    category: "Customer Support",
    description: "Synchronize user profiles and organization data with ticketing tiers.",
    connected: false,
    syncStatus: "Not Connected",
    recordsCount: "0 records",
    iconColor: "#03363D"
  }
];

// Empty fallback collections
export const RECENT_IMPORTS = [];
export const INITIAL_CUSTOMERS = [];
export const INITIAL_NOTIFICATIONS = [];
export const KPI_METRICS = {
  totalImports: { label: "Total Imports", value: "0", change: "0%", trend: "neutral", period: "All time", subtitle: "No imports yet" },
  recordsProcessed: { label: "Records Ingested", value: "0", change: "0%", trend: "neutral", period: "All time", subtitle: "Staged records" },
  successfulRecords: { label: "Datasets Staged", value: "0", rate: "100%", change: "0%", trend: "neutral", period: "Readiness", subtitle: "Validated files" },
  failedRecords: { label: "Attention Needed", value: "0", rate: "0%", change: "0%", trend: "neutral", period: "Errors", subtitle: "Zero file errors" }
};
export const MIGRATION_ACTIVITY = { "7d": [], "30d": [], "90d": [] };
export const DATA_QUALITY_DATA = [];
