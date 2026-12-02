// Stand-in for the Arc chain: a tiny JSON-RPC server that keeps escrow state and follows the
// deployed contract's rules (only the client funds and approves; approval needs a request).
import http from "node:http";
import { decodeFunctionData, encodeFunctionResult, getAddress, keccak256, toHex } from "viem";
import { FACTORY_ABI, ESCROW_ABI, USDC_ABI } from "../../../lib/escrow-abi.ts";
import { ARC_PORT, CLIENT, FACTORY, USDC } from "./fixtures.mjs";

const lc = (a) => String(a).toLowerCase();
let balances, allowances, escrows, byInvoice, receipts;
function reset() {
  balances = { [lc(CLIENT)]: 50_000_000_000n }; // 50,000 USDC (6 decimals)
  allowances = {}; // `${owner}:${spender}` -> amount
  escrows = {}; // address -> state
  byInvoice = {}; // invoiceId -> address
  receipts = {};
}
reset();
let block = 100n, nonce = 0;

function revert(msg) { const e = new Error(msg); e.revert = true; throw e; }

function call(to, data) {
  const t = lc(to);
  if (t === lc(FACTORY)) {
    const { functionName, args } = decodeFunctionData({ abi: FACTORY_ABI, data });
    if (functionName === "getEscrowByInvoice") return encodeFunctionResult({ abi: FACTORY_ABI, functionName, result: byInvoice[args[0]] || "0x0000000000000000000000000000000000000000" });
  }
  if (t === lc(USDC)) {
    const { functionName, args } = decodeFunctionData({ abi: USDC_ABI, data });
    if (functionName === "balanceOf") return encodeFunctionResult({ abi: USDC_ABI, functionName, result: balances[lc(args[0])] || 0n });
    if (functionName === "allowance") return encodeFunctionResult({ abi: USDC_ABI, functionName, result: allowances[`${lc(args[0])}:${lc(args[1])}`] || 0n });
    if (functionName === "decimals") return encodeFunctionResult({ abi: USDC_ABI, functionName, result: 6 });
  }
  const e = escrows[t];
  if (e) {
    const { functionName, args } = decodeFunctionData({ abi: ESCROW_ABI, data });
    const r = {
      client: e.client, freelancer: e.freelancer, router: e.router, token: e.token, cancelled: e.cancelled,
      funded: e.funded, totalAmount: e.total, disputeWindow: 604800n, getMilestoneCount: BigInt(e.milestones.length),
      totalReleased: e.milestones.filter((m) => m.status === 2).reduce((s, m) => s + m.amount, 0n),
      isFullyReleased: e.milestones.every((m) => m.status === 2), getBalance: e.funded ? e.total : 0n,
    };
    if (functionName === "getMilestone") { const m = e.milestones[Number(args[0])]; return encodeFunctionResult({ abi: ESCROW_ABI, functionName, result: [m.title, m.amount, m.status, m.requestedAt] }); }
    if (functionName in r) return encodeFunctionResult({ abi: ESCROW_ABI, functionName, result: r[functionName] });
  }
  revert(`unsupported call to ${to}`);
}

function send({ from, to, data }) {
  const f = lc(from), t = lc(to);
  if (t === lc(USDC)) {
    const { functionName, args } = decodeFunctionData({ abi: USDC_ABI, data });
    if (functionName === "approve") allowances[`${f}:${lc(args[0])}`] = args[1];
  } else if (t === lc(FACTORY)) {
    const { functionName, args } = decodeFunctionData({ abi: FACTORY_ABI, data });
    if (functionName !== "createEscrow") revert("unknown factory call");
    const [token, freelancer, router, total, windowDays, invoiceId, titles, amounts] = args;
    if (byInvoice[invoiceId]) revert("Already exists");
    const addr = getAddress("0x" + keccak256(toHex(invoiceId)).slice(26));
    escrows[lc(addr)] = { client: getAddress(from), freelancer, router, token, total, funded: false, cancelled: false, windowDays,
      milestones: titles.map((title, i) => ({ title, amount: amounts[i], status: 0, requestedAt: 0n })) };
    byInvoice[invoiceId] = addr;
  } else if (escrows[t]) {
    const e = escrows[t];
    const { functionName, args } = decodeFunctionData({ abi: ESCROW_ABI, data });
    if (functionName === "fund") {
      if (f !== lc(e.client)) revert("Not client");
      const key = `${f}:${t}`; if ((allowances[key] || 0n) < e.total) revert("allow");
      balances[f] -= e.total; allowances[key] -= e.total; e.funded = true;
    } else if (functionName === "approveMilestone") {
      if (f !== lc(e.client)) revert("Not client");
      const m = e.milestones[Number(args[0])]; if (m.status !== 1) revert("Not requested"); m.status = 2;
    } else if (functionName === "requestRelease") {
      if (f !== lc(e.freelancer)) revert("Not freelancer");
      const m = e.milestones[Number(args[0])]; m.status = 1; m.requestedAt = BigInt(Math.floor(Date.now() / 1000));
    } else revert(`unsupported ${functionName}`);
  } else revert(`unknown contract ${to}`);
  block += 1n;
  const hash = keccak256(toHex(`tx-${++nonce}`));
  receipts[hash] = { transactionHash: hash, transactionIndex: "0x0", blockHash: keccak256(toHex(`block-${block}`)), blockNumber: toHex(block),
    from: f, to: t, cumulativeGasUsed: "0x5208", gasUsed: "0x5208", effectiveGasPrice: "0x1", contractAddress: null,
    logs: [], logsBloom: "0x" + "0".repeat(512), status: "0x1", type: "0x2" };
  return hash;
}

function rpc(q) {
  const ok = (result) => ({ jsonrpc: "2.0", id: q.id, result });
  try {
    switch (q.method) {
      case "eth_chainId": return ok("0x4cef52");
      case "net_version": return ok("5042002");
      case "eth_blockNumber": return ok(toHex(block));
      case "eth_call": return ok(call(q.params[0].to, q.params[0].data));
      case "eth_sendTransaction": return ok(send(q.params[0]));
      case "eth_getTransactionReceipt": return ok(receipts[q.params[0]] || null);
      case "eth_getTransactionByHash": { const r = receipts[q.params[0]]; return ok(r ? { hash: r.transactionHash, blockHash: r.blockHash, blockNumber: r.blockNumber, from: r.from, to: r.to, input: "0x", value: "0x0", nonce: "0x0", gas: "0x5208", gasPrice: "0x1", transactionIndex: "0x0", type: "0x2", v: "0x0", r: "0x0", s: "0x0", chainId: "0x4cef52" } : null); }
      case "eth_getBlockByNumber": return ok({ number: toHex(block), hash: keccak256(toHex(`block-${block}`)), timestamp: toHex(Math.floor(Date.now() / 1000)), baseFeePerGas: "0x1", transactions: [] });
      case "eth_gasPrice": return ok("0x1");
      case "eth_estimateGas": return ok("0x5208");
      default: return ok(null);
    }
  } catch (e) {
    return { jsonrpc: "2.0", id: q.id, error: { code: 3, message: `execution reverted: ${e.message}` } };
  }
}

http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*"); res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  let raw = ""; req.on("data", (c) => (raw += c));
  req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/__test/reset") { reset(); return res.end(JSON.stringify({ ok: true })); }
    // Test hook: the freelancer marks a milestone delivered.
    if (url.pathname === "/__test/request") {
      const e = escrows[lc(byInvoice[url.searchParams.get("invoice")] || "")];
      if (!e) { res.writeHead(404); return res.end("{}"); }
      send({ from: e.freelancer, to: byInvoice[url.searchParams.get("invoice")], data: "0x" + "" + encodeRequest(Number(url.searchParams.get("index"))) });
      return res.end(JSON.stringify({ ok: true }));
    }
    const q = JSON.parse(raw || "{}");
    res.end(JSON.stringify(Array.isArray(q) ? q.map(rpc) : rpc(q)));
  });
}).listen(ARC_PORT, "127.0.0.1", () => console.log(`arc stand-in on ${ARC_PORT}`));

import { encodeFunctionData } from "viem";
function encodeRequest(index) { return encodeFunctionData({ abi: ESCROW_ABI, functionName: "requestRelease", args: [BigInt(index)] }).slice(2); }
