/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_INQUIRY_ENDPOINT?: string;
  readonly VITE_TRYON_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
