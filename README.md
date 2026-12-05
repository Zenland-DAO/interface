# Zenland Interface

The official web interface for [Zenland](https://zen.land) — a decentralized escrow protocol for secure peer-to-peer transactions.

## Overview

This interface provides a user-friendly way to interact with Zenland smart contracts, allowing users to:

- Create and manage escrow agreements
- Track transaction status and milestones
- Resolve disputes through the agent network
- Connect with multiple wallet providers

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Web3**: wagmi v3 + viem
- **State**: TanStack Query
- **i18n**: next-intl

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/Zenland-DAO/interface.git
cd interface

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:3001`

### Environment Variables

Create a `.env.local` file with the required variables. See the deployment documentation for details.

#### RPC

The browser never talks to an RPC provider with a key. It calls the app's own
proxy (`/api/rpc/{chainId}`), which forwards to dRPC, and falls back to keyless
public RPCs. Server-only variables, read at runtime (no `NEXT_PUBLIC_` prefix):

| Variable | Default | Purpose |
| --- | --- | --- |
| `DRPC_KEY` | none | dRPC key. Without it everything goes to public RPCs, which don't serve old logs, so the snapshot route's first full sync fails. Use your own key in a fork. |
| `RPC_PROXY_ALLOWED_ORIGINS` | `https://zen.land` | Comma-separated origins allowed to call the proxy in production |
| `RPC_PROXY_IP_BUDGET` | `600` | Units per client IP per minute (`eth_getLogs` = 5, other calls = 1); past it: HTTP 429 |
| `RPC_PROXY_DRPC_BUDGET` | `2000` | Units per minute all clients may spend on dRPC; past it the proxy uses public RPCs only |
| `RPC_PROXY_DRPC_DAILY_BUDGET` | `200000` | Same, per UTC day |

Lock the dRPC key to the server's IP in the dRPC dashboard: the key is only
ever used server-side. Policy details are in `lib/rpc-proxy.ts`.

## Project Structure

```
interface/
├── app/                 # Next.js App Router pages
│   ├── (app)/          # Authenticated app routes
│   └── [locale]/       # Localized marketing pages
├── components/
│   ├── app/            # App-specific components
│   ├── marketing/      # Landing page components
│   ├── shared/         # Reusable components
│   └── ui/             # Base UI components
├── hooks/              # Custom React hooks
├── lib/                # Utilities and configurations
├── locales/            # Translation files
└── public/             # Static assets
```

## Related Repositories

- **Smart Contracts**: [Zenland-DAO/core](https://github.com/Zenland-DAO/core) — Core escrow protocol contracts
- **Documentation**: [docs.zen.land](https://docs.zen.land)

## License

This project is licensed under the [Business Source License 1.1](LICENSE).

- **Change Date**: February 11, 2030
- **Change License**: MIT License

The BSL allows you to view, modify, and use the code for non-production purposes. After the Change Date, the code will be available under the MIT License.

For production use before the Change Date, please contact the Zenland DAO.
