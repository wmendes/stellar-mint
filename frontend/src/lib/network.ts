/** Network + asset config, read from VITE_* env (populated from asset.artifacts.json). */
import { Networks } from "@stellar/stellar-sdk";

export const HORIZON_URL = import.meta.env.VITE_HORIZON_URL ?? "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = import.meta.env.VITE_NETWORK_PASSPHRASE ?? Networks.TESTNET;
export const FRIENDBOT_URL = import.meta.env.VITE_FRIENDBOT_URL ?? "https://friendbot.stellar.org";

export const CBRL_ISSUER = import.meta.env.VITE_CBRL_ISSUER ?? "";
export const USDX_ISSUER = import.meta.env.VITE_USDX_ISSUER ?? "";
export const POOL_ID = import.meta.env.VITE_POOL_ID ?? "";

export const isConfigured = Boolean(CBRL_ISSUER && USDX_ISSUER);
