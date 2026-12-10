/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Full address of the co-op server, e.g. wss://your-service.onrender.com. Empty: solo only. */
  readonly VITE_SERVER_URL?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
/** Version of the game, taken from toki.json when building. */
declare const __VERSION__: string;
