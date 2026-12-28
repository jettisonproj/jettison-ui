interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  readonly VITE_WORKFLOW_UI_URL: string;
  readonly VITE_ARGOCD_UI_URL: string;
  readonly VITE_FLOW_DEFINITION_UI_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
