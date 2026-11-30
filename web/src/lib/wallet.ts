"use client";

import { ARENA_PATH, CHAIN_ID, RPC_URL } from "./config";

// Thin wrapper over the Adena browser wallet (window.adena). Every call is
// signed and sent by the user's own wallet; this app never sees keys.

interface AdenaResponse<T = unknown> {
  status: "success" | "failure";
  type: string;
  message: string;
  data: T;
}

interface Adena {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<{ address: string; chainId: string }>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  AddNetwork(n: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  DoContract(tx: {
    messages: { type: string; value: Record<string, unknown> }[];
    gasFee: number;
    gasWanted: number;
    memo?: string;
  }): Promise<AdenaResponse<{ hash: string; height: string }>>;
}

declare global {
  interface Window {
    adena?: Adena;
  }
}

export class WalletError extends Error {}

export function hasAdena(): boolean {
  return typeof window !== "undefined" && !!window.adena;
}

function adena(): Adena {
  if (!window.adena) throw new WalletError("Adena wallet not found. Install it from adena.app.");
  return window.adena;
}

/** Connects the wallet, switching it to this app's chain. Returns the address. */
export async function connect(): Promise<string> {
  const a = adena();
  const est = await a.AddEstablish("Code Arena");
  if (est.status !== "success" && est.type !== "ALREADY_CONNECTED") {
    throw new WalletError(est.message || "Connection refused");
  }
  let acct = await a.GetAccount();
  if (acct.status !== "success") throw new WalletError(acct.message || "No account");
  if (acct.data.chainId !== CHAIN_ID) {
    const sw = await a.SwitchNetwork(CHAIN_ID);
    if (sw.status !== "success") {
      await a.AddNetwork({ chainId: CHAIN_ID, chainName: CHAIN_ID, rpcUrl: RPC_URL });
      const again = await a.SwitchNetwork(CHAIN_ID);
      if (again.status !== "success") throw new WalletError(again.message || `Switch Adena to ${CHAIN_ID}`);
    }
    acct = await a.GetAccount();
  }
  return acct.data.address;
}

/**
 * Calls a crossing function on the arena realm, signed by the user.
 * Gas: matches take 40-80M gas, so ask for 300M (unused gas is not charged).
 */
export async function callArena(func: string, args: string[]): Promise<{ hash: string; height: string }> {
  return callRealm(ARENA_PATH, func, args);
}

/** Calls a crossing function on any realm, signed by the user. */
export async function callRealm(
  pkgPath: string,
  func: string,
  args: string[],
  gas: { wanted: number; fee: number } = { wanted: 300000000, fee: 400000 },
): Promise<{ hash: string; height: string }> {
  const caller = await connect();
  const res = await adena().DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: { caller, send: "", pkg_path: pkgPath, func, args },
      },
    ],
    gasFee: gas.fee,
    gasWanted: gas.wanted,
  });
  if (res.status !== "success") throw new WalletError(res.message || "Transaction failed");
  return res.data;
}

/** The same call as a gnokey command, for people without Adena. */
export function gnokeyCommand(
  func: string,
  args: string[],
  pkgPath: string = ARENA_PATH,
  gas: { wanted: number; fee: number } = { wanted: 300000000, fee: 400000 },
): string {
  const a = args.map((x) => `-args ${JSON.stringify(x)}`).join(" ");
  return `gnokey maketx call -pkgpath ${pkgPath} -func ${func} ${a} -gas-fee ${gas.fee}ugnot -gas-wanted ${gas.wanted} -max-deposit 10000000ugnot -broadcast -chainid ${CHAIN_ID} -remote ${RPC_URL} <your-key>`;
}
