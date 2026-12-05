/**
 * Policy for the browser-facing RPC proxy (`app/api/rpc/[chainId]/route.ts`).
 *
 * The proxy keeps the dRPC key on the server, so dRPC can be locked to the
 * server's IP and a leaked key is useless elsewhere. Because anyone can call
 * the proxy itself, it only forwards what the app needs:
 * - read-only methods from an allowlist (wallets send transactions through
 *   their own RPC)
 * - eth_getLogs with an address filter and a bounded block range
 * - a per-IP budget per minute; past it the client gets 429 and wagmi falls
 *   back to public RPCs
 * - a global dRPC budget per minute; past it requests are served by public
 *   RPCs only, which caps dRPC spend even under a distributed attack
 *
 * State is in memory: fine for the single Node process we run.
 */

import { getDrpcUrl, PUBLIC_RPC_URLS, type SupportedChainId } from "@/lib/rpc";

/** Read-only methods used by wagmi, viem and @zenland/sdk */
const ALLOWED_METHODS = new Set([
  "eth_blockNumber",
  "eth_call",
  "eth_chainId",
  "eth_estimateGas",
  "eth_feeHistory",
  "eth_gasPrice",
  "eth_getBalance",
  "eth_getBlockByHash",
  "eth_getBlockByNumber",
  "eth_getCode",
  "eth_getLogs",
  "eth_getTransactionByHash",
  "eth_getTransactionCount",
  "eth_getTransactionReceipt",
  "eth_maxPriorityFeePerGas",
  "net_version",
]);

export const MAX_BODY_BYTES = 64 * 1024;
const MAX_BATCH_SIZE = 20;
const UPSTREAM_TIMEOUT_MS = 15_000;

/**
 * Widest eth_getLogs block span. The error for wider queries says "range" and
 * "too large", which makes @zenland/sdk halve the range and retry.
 */
const MAX_LOG_BLOCK_RANGE = 100_000n;

/** Budget units per method; anything else costs 1 */
const METHOD_COST: Record<string, number> = { eth_getLogs: 5 };

/** Budget units one client IP may spend per minute */
const IP_BUDGET_PER_MINUTE = envInt("RPC_PROXY_IP_BUDGET", 600);

/** Budget units all clients together may spend on dRPC per minute */
const DRPC_BUDGET_PER_MINUTE = envInt("RPC_PROXY_DRPC_BUDGET", 6_000);

/** Origins allowed to call the proxy in production (comma-separated env) */
const ALLOWED_ORIGINS = (process.env.RPC_PROXY_ALLOWED_ORIGINS ?? "https://zen.land")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function envInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

// ---------------------------------------------------------------------------
// JSON-RPC parsing and validation
// ---------------------------------------------------------------------------

type JsonRpcId = string | number | null;

interface JsonRpcCall {
  jsonrpc: "2.0";
  id: JsonRpcId;
  method: string;
  params?: unknown[];
}

interface JsonRpcErrorResponse {
  jsonrpc: "2.0";
  id: JsonRpcId;
  error: { code: number; message: string };
}

export function rpcError(id: JsonRpcId, code: number, message: string): JsonRpcErrorResponse {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

export type ParsedRpcRequest =
  | { ok: true; calls: JsonRpcCall[]; batch: boolean }
  | { ok: false; body: JsonRpcErrorResponse | JsonRpcErrorResponse[] };

/**
 * Parses a JSON-RPC body (single call or batch) and checks every call
 * against the proxy policy. A batch with any rejected call is rejected whole.
 */
export function parseRpcRequest(text: string): ParsedRpcRequest {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, body: rpcError(null, -32700, "Parse error") };
  }

  const batch = Array.isArray(json);
  const items = batch ? (json as unknown[]) : [json];
  if (items.length === 0 || items.length > MAX_BATCH_SIZE) {
    return { ok: false, body: rpcError(null, -32600, `Batch must hold 1-${MAX_BATCH_SIZE} calls`) };
  }

  const errors: JsonRpcErrorResponse[] = [];
  for (const item of items) {
    const error = validateCall(item);
    if (error) errors.push(error);
  }
  if (errors.length > 0) return { ok: false, body: batch ? errors : errors[0] };

  return { ok: true, calls: items as JsonRpcCall[], batch };
}

function validateCall(item: unknown): JsonRpcErrorResponse | null {
  if (typeof item !== "object" || item === null) return rpcError(null, -32600, "Invalid request");
  const call = item as Partial<JsonRpcCall>;
  const id = typeof call.id === "string" || typeof call.id === "number" ? call.id : null;

  if (call.jsonrpc !== "2.0" || typeof call.method !== "string") {
    return rpcError(id, -32600, "Invalid request");
  }
  if (call.params !== undefined && !Array.isArray(call.params)) {
    return rpcError(id, -32602, "params must be an array");
  }
  if (!ALLOWED_METHODS.has(call.method)) {
    return rpcError(id, -32601, `Method ${call.method} is not available on this endpoint`);
  }
  if (call.method === "eth_getLogs") {
    const message = validateLogFilter(call.params?.[0]);
    if (message) return rpcError(id, -32602, message);
  }
  return null;
}

const HEX_QUANTITY = /^0x[0-9a-f]+$/i;

function validateLogFilter(filter: unknown): string | null {
  if (typeof filter !== "object" || filter === null) return "eth_getLogs needs a filter object";
  const { address, blockHash, fromBlock, toBlock } = filter as Record<string, unknown>;

  const hasAddress =
    typeof address === "string" || (Array.isArray(address) && address.length > 0);
  if (!hasAddress) return "eth_getLogs needs an address filter";

  // A single block by hash is always small
  if (typeof blockHash === "string") return null;

  if (typeof fromBlock !== "string" || typeof toBlock !== "string" ||
      !HEX_QUANTITY.test(fromBlock) || !HEX_QUANTITY.test(toBlock)) {
    return "eth_getLogs needs fromBlock and toBlock as block numbers";
  }
  if (BigInt(toBlock) - BigInt(fromBlock) > MAX_LOG_BLOCK_RANGE) {
    return `Block range too large: at most ${MAX_LOG_BLOCK_RANGE} blocks per eth_getLogs`;
  }
  return null;
}

/** Budget units a request spends */
export function requestCost(calls: JsonRpcCall[]): number {
  return calls.reduce((sum, call) => sum + (METHOD_COST[call.method] ?? 1), 0);
}

// ---------------------------------------------------------------------------
// Origin and rate budgets
// ---------------------------------------------------------------------------

/**
 * Browsers always send Origin on a POST. Requiring it doesn't stop scripts
 * (they can fake it) but keeps other sites from using the proxy from their
 * pages. Any origin is fine in development.
 */
export function isAllowedOrigin(origin: string | null): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return origin !== null && ALLOWED_ORIGINS.includes(origin);
}

/**
 * Client IP. zen.land is behind Cloudflare, which sets cf-connecting-ip;
 * x-real-ip / the last x-forwarded-for hop cover running without it.
 */
export function getClientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
    "unknown"
  );
}

/** Fixed one-minute windows of spendable units per key */
class MinuteBudget {
  private minute = 0;
  private readonly used = new Map<string, number>();

  constructor(
    private readonly limit: number,
    private readonly maxKeys = 50_000,
  ) {}

  /** Spends `cost` units for `key`; false (and nothing spent) if over the limit */
  take(key: string, cost: number): boolean {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== this.minute) {
      this.minute = minute;
      this.used.clear();
    }
    const used = this.used.get(key);
    // Bound memory when flooded from many IPs
    if (used === undefined && this.used.size >= this.maxKeys) return false;
    if ((used ?? 0) + cost > this.limit) return false;
    this.used.set(key, (used ?? 0) + cost);
    return true;
  }
}

/** Seconds until the current budget window ends */
export function secondsUntilNextWindow(): number {
  return 60 - Math.floor((Date.now() % 60_000) / 1000);
}

const ipBudget = new MinuteBudget(IP_BUDGET_PER_MINUTE);
const drpcBudget = new MinuteBudget(DRPC_BUDGET_PER_MINUTE, 1);

export function takeIpBudget(ip: string, cost: number): boolean {
  return ipBudget.take(ip, cost);
}

export function takeDrpcBudget(cost: number): boolean {
  return drpcBudget.take("drpc", cost);
}

// ---------------------------------------------------------------------------
// Upstream forwarding
// ---------------------------------------------------------------------------

/**
 * JSON-RPC errors that mean the provider refused to serve us (bad key, out of
 * credits, rate-limited) rather than answered (e.g. "execution reverted").
 * These move on to the next upstream.
 */
const PROVIDER_REFUSAL =
  /api.?key|quota|balance|payment|unauthori[sz]ed|forbidden|rate.?limit|too many requests|capacity|not (allowed|supported|whitelisted)|disabled/i;

function isProviderRefusal(body: unknown): boolean {
  const items = Array.isArray(body) ? body : [body];
  return items.some((item) => {
    const message = (item as { error?: { message?: unknown } } | null)?.error?.message;
    return typeof message === "string" && PROVIDER_REFUSAL.test(message);
  });
}

/**
 * Sends the body to dRPC (when allowed and configured), then to the public
 * RPCs, returning the first real answer. Null when every upstream failed.
 * Upstream URLs are never logged or returned: the dRPC one holds the key.
 */
export async function forwardToUpstream(
  chainId: SupportedChainId,
  body: string,
  useDrpc: boolean,
): Promise<string | null> {
  const drpcUrl = useDrpc ? getDrpcUrl(chainId) : undefined;
  const upstreams = drpcUrl ? [drpcUrl, ...PUBLIC_RPC_URLS[chainId]] : [...PUBLIC_RPC_URLS[chainId]];

  for (const [index, url] of upstreams.entries()) {
    const isLast = index === upstreams.length - 1;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!response.ok) continue;
      const text = await response.text();
      if (isLast) return text;
      if (!isProviderRefusal(JSON.parse(text))) return text;
    } catch {
      // Timeout, network error or non-JSON body: try the next upstream
    }
  }
  return null;
}
