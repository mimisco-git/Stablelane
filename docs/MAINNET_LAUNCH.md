# Arc mainnet launch checklist

Stablelane runs on Arc **testnet** today. The code is ready to run on mainnet: the whole app reads
its network from one setting (`lib/arc-network.ts`). What's missing is the work below. Do it in order;
each step depends on the ones before it.

Facts verified on 2026-12-01:

| | Testnet | Mainnet |
|---|---|---|
| Chain ID | 5042002 | 5042 |
| RPC | https://rpc.testnet.arc.io | https://rpc.mainnet.arc.io |
| Explorer | https://explorer.testnet.arc.io | https://explorer.arc.io |
| USDC | `0x3600…0000` | `0x3600…0000` (same) |
| EURC | `0x89B5…D72a` | **unknown**: not at the testnet address |
| Escrow factory | `0xef8a…ddf9` | **not deployed** |

---

## 1. Contracts: source, fixes, audit

Real client money will sit in these contracts. Nothing else on this list matters until this is done.

- [ ] **Get the Solidity source** for `MilestoneEscrowFactory`, the escrow, and `SplitPayoutRouter`. It is
      not in this repository and not verified on the explorer; only bytecode exists. Without source there
      is nothing to audit or verify.
- [ ] **Fix the payout router.** With no split template it sends every released milestone to its
      deployer's address instead of the freelancer (verified by running the deployed bytecode on
      2026-11-30). The app now creates escrows without the router; either fix the router or leave it out
      of mainnet entirely.
- [ ] **Decide on disputes.** Today the client can only approve, or cancel for a full refund before the
      first release; the freelancer can claim after 7 days. There is no dispute that pauses the clock.
      Decide whether mainnet needs one (recommended) before deploying.
- [ ] **Stop invoice-id squatting.** The factory keys escrows by invoice id, and anyone can register an
      escrow for a public id first. Key by `(client, invoiceId)` or require a signature from Stablelane.
- [ ] **Independent security audit** of the final contracts. Fix every high and medium finding.
- [ ] **Test suite** for the contracts (Foundry or Hardhat): approve, request, claim after window,
      cancel, wrong caller, wrong token, re-entrancy, rounding.

## 2. Deploy

- [ ] Deploy from a **hardware wallet or multisig** you control, never a hot key on a laptop.
- [ ] **Verify the source** on https://explorer.arc.io.
- [ ] Do a **small real payment** end to end (e.g. 1 USDC) before announcing anything.

## 3. Configure Vercel (production)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_ARC_NETWORK` | `mainnet` |
| `NEXT_PUBLIC_MAINNET_ESCROW_FACTORY_ADDRESS` | deployed factory |
| `NEXT_PUBLIC_MAINNET_ESCROW_ROUTER_ADDRESS` | only if the router is fixed and audited |
| `NEXT_PUBLIC_ARC_MAINNET_EURC` | EURC address from Circle's docs; leave unset to keep EURC payments off |
| `NEXT_PUBLIC_ARC_USYC` | USYC mainnet address, for the Treasury page |
| `ARC_RPC_URL` (server only) | a paid RPC provider, so payment checks don't depend on the public endpoint |

Leave the old testnet-only variables as they are; the app ignores them on mainnet.

Until the factory address is set, the payment page shows "Online payment isn't open on Arc yet"
instead of starting a payment, so switching the flag early can't send money anywhere.

## 4. Product and legal

- [ ] Rewrite **Terms** (`app/terms/page.tsx`) and **Privacy** (`app/privacy/page.tsx`): both describe a
      testnet preview with no real funds. Have a lawyer review fees, refunds, disputes, custody and the
      countries you serve.
- [ ] Update the **landing roadmap** copy (`app/page.tsx`, "50 active workspaces on Arc testnet").
- [ ] Decide on **KYC/AML** obligations for the corridors you launch in.
- [ ] Set up **monitoring**: uptime alerts for the site and Supabase, error tracking (e.g. Sentry), and an
      alert on failed `confirm-funding` calls.
- [ ] Keep a **testnet deployment** (a separate Vercel project with `NEXT_PUBLIC_ARC_NETWORK=testnet`) for
      demos and QA.

## 5. Switch

1. Set the variables above on a **preview** deployment first; pay a real 1 USDC invoice there.
2. Then set them on production and redeploy.
3. Watch the first real payments closely.
