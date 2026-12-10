/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Full address of the co-op server, e.g. wss://your-service.onrender.com. Empty: solo only. */
  readonly VITE_SERVER_URL?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
