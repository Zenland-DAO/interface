import { isSupportedChainId } from "@/lib/rpc";
import {
  forwardToUpstream,
  getClientIp,
  isAllowedOrigin,
  MAX_BODY_BYTES,
  parseRpcRequest,
  requestCost,
  rpcError,
  secondsUntilNextWindow,
  takeDrpcBudget,
  takeIpBudget,
} from "@/lib/rpc-proxy";

/**
 * JSON-RPC proxy for the browser: POST /api/rpc/{chainId}.
 *
 * Holds the dRPC key server-side and forwards only what the app needs.
 * The policy (allowlist, budgets, upstream failover) lives in `@/lib/rpc-proxy`.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ chainId: string }> },
) {
  const chainId = Number((await params).chainId);
  if (!isSupportedChainId(chainId)) {
    return json(rpcError(null, -32600, "Unsupported chain"), 404);
  }

  if (!isAllowedOrigin(request.headers.get("origin"))) {
    return json(rpcError(null, -32600, "Origin not allowed"), 403);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json(rpcError(null, -32600, "Request body too big"), 413);
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return json(rpcError(null, -32600, "Request body too big"), 413);
  }

  const parsed = parseRpcRequest(text);
  if (!parsed.ok) return json(parsed.body);

  const cost = requestCost(parsed.calls);
  if (!takeIpBudget(getClientIp(request.headers), cost)) {
    const retryAfter = secondsUntilNextWindow();
    // Worded without "limit" / "too many": @zenland/sdk treats those as
    // "range too large" and would split the query into more requests.
    const message = `Request quota for this client is used up, retry in ${retryAfter}s`;
    const id = parsed.batch ? null : parsed.calls[0].id;
    return json(rpcError(id, -32005, message), 429, { "Retry-After": String(retryAfter) });
  }

  // Over the global dRPC budget: serve from public RPCs only
  const useDrpc = takeDrpcBudget(cost);
  const answer = await forwardToUpstream(chainId, text, useDrpc);
  if (answer === null) {
    return json(rpcError(null, -32603, "All upstream RPC providers failed"), 502);
  }

  return new Response(answer, {
    headers: { "Content-Type": "application/json", ...NO_STORE },
  });
}
