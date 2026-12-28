interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  readonly VITE_WORKFLOW_UI_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
