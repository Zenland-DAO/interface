/**
 * Shared RPC / chain configuration — single source of truth.
 *
 * Both the wagmi config (wallet + hooks) and the standalone viem clients
 * (e.g. the PDF `/verify` page) MUST consume RPC endpoints from here so we
 * never accidentally fall back to viem's default public RPC.
 *
 * Where requests go:
 * - Browser: our own proxy (`/api/rpc/{chainId}`, see
 *   `app/api/rpc/[chainId]/route.ts`), then keyless public RPCs if the proxy
 *   fails or rate-limits. The browser never sees a provider key.
 * - Server (proxy, snapshot route, SSR): dRPC when `DRPC_KEY` is set, then
 *   the same public RPCs. Without a key (e.g. a fork) everything still works
 *   on public RPCs alone.
 */

import {
  createPublicClient,
  fallback,
  http,
  type Chain,
  type PublicClient,
  type Transport,
} from "viem";
import { mainnet, sepolia } from "viem/chains";

/**
 * Supported chains for the app. Keep this list small and explicit.
 */
export const appChains = [mainnet, sepolia] as const;

/**
 * Union of chain ids we support.
 */
export type SupportedChainId = (typeof appChains)[number]["id"];

/**
 * Per-chain metadata (viem chain object + human-readable name).
 */
export const CHAIN_CONFIGS = {
  [mainnet.id]: { chain: mainnet, name: "Ethereum Mainnet" },
  [sepolia.id]: { chain: sepolia, name: "Sepolia Testnet" },
} as const satisfies Record<SupportedChainId, { chain: Chain; name: string }>;

/** dRPC network slug per chain */
const DRPC_NETWORKS = {
  [mainnet.id]: "ethereum",
  [sepolia.id]: "sepolia",
} as const satisfies Record<SupportedChainId, string>;

/**
 * Keyless public endpoints: fallback when dRPC fails, is over budget or has
 * no key configured.
 */
export const PUBLIC_RPC_URLS = {
  [mainnet.id]: ["https://ethereum-rpc.publicnode.com", "https://eth.drpc.org"],
  [sepolia.id]: ["https://ethereum-sepolia-rpc.publicnode.com", "https://sepolia.drpc.org"],
} as const satisfies Record<SupportedChainId, readonly string[]>;

/** Path of the RPC proxy route; requests go to `${RPC_PROXY_PATH}/{chainId}` */
export const RPC_PROXY_PATH = "/api/rpc";

/**
 * Type guard: is this chain id one we support?
 */
export function isSupportedChainId(
  chainId: number,
): chainId is SupportedChainId {
  return chainId in CHAIN_CONFIGS;
}

/**
 * dRPC endpoint for a chain, or undefined when `DRPC_KEY` is not set.
 *
 * Server only. `DRPC_KEY` has no `NEXT_PUBLIC_` prefix, so Next.js never
 * inlines it into the browser bundle, where this always returns undefined.
 */
export function getDrpcUrl(chainId: SupportedChainId): string | undefined {
  const key = process.env.DRPC_KEY?.trim();
  return key ? `https://lb.drpc.live/${DRPC_NETWORKS[chainId]}/${key}` : undefined;
}

/**
 * Endpoints for the current environment, primary first.
 * Browser: proxy, then public. Server: dRPC (if configured), then public.
 */
export function getRpcUrls(chainId: SupportedChainId): string[] {
  const primary =
    typeof window === "undefined"
      ? getDrpcUrl(chainId)
      : // Absolute: viem parses the URL
        `${window.location.origin}${RPC_PROXY_PATH}/${chainId}`;
  return primary ? [primary, ...PUBLIC_RPC_URLS[chainId]] : [...PUBLIC_RPC_URLS[chainId]];
}

/**
 * Human-readable chain name.
 */
export function getChainName(chainId: number): string {
  return isSupportedChainId(chainId)
    ? CHAIN_CONFIGS[chainId].name
    : `Unknown Chain (${chainId})`;
}

/**
 * Block explorer URL for an address on a supported chain.
 */
export function getBlockExplorerUrl(chainId: number, address: string): string {
  if (chainId === mainnet.id) {
    return `https://etherscan.io/address/${address}`;
  }
  return `https://sepolia.etherscan.io/address/${address}`;
}

/**
 * Transport that tries each endpoint in order. The primary gets one retry so
 * a rate-limited or failing proxy hands over to public RPCs quickly.
 */
function createAppTransport(chainId: SupportedChainId): Transport {
  const [primary, ...rest] = getRpcUrls(chainId);
  return fallback([http(primary, { retryCount: 1 }), ...rest.map((url) => http(url))]);
}

/**
 * wagmi transport map built from the shared RPC endpoints.
 */
export const wagmiTransports = {
  [mainnet.id]: createAppTransport(mainnet.id),
  [sepolia.id]: createAppTransport(sepolia.id),
};

/**
 * Create a viem public client for a supported chain using the shared
 * endpoints. Use this instead of `createPublicClient({ transport: http() })`,
 * which would fall back to viem's default public RPC.
 */
export function createAppPublicClient(
  chainId: SupportedChainId,
): PublicClient {
  const { chain } = CHAIN_CONFIGS[chainId];
  return createPublicClient({
    chain,
    transport: createAppTransport(chainId),
  });
}
