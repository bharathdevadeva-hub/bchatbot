const env = /** @type {any} */ (import.meta).env;

export const appParams = {
  appId: env.VITE_BASE44_APP_ID || "",
  token: env.VITE_BASE44_APP_TOKEN || "",
  functionsVersion: env.VITE_BASE44_FUNCTIONS_VERSION || "v1",
  backendUrl: env.VITE_BASE44_BACKEND_URL || undefined,
  appBaseUrl: env.VITE_BASE44_APP_BASE_URL || "",
};
