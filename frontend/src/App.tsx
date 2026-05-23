import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract, useBalance } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { arcTestnet } from "./wagmi";
import { parseEther, formatEther } from "viem";
import { shortAddr, formatDistanceToNow } from "./utils";

const ADDR = (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) || "0x0000000000000000000000000000000000000000";
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "claim", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "proof", type: "string" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getAll", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "id", type: "uint256" }, { name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "reward", type: "uint256" }, { name: "claimer", type: "address" }, { name: "proof", type: "string" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }, { name: "resolvedAt", type: "uint256" }] }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const AC = "#ef4444";
const STATUS = ["Open", "Claimed", "Cancelled"];
const STATUS_COLORS = ["#22c55e", "#3b82f6", "#64748b"];

export default function App() {
  const { isConnected, address } = useAccount();
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [reward, setReward] = useState("1");
  const [claimId, setClaimId] = useState(""); const [proof, setProof] = useState("");
  const [done, setDone] = useState(false); const [tab, setTab] = useState<"all" | "create">("all");
  const { data: bal } = useBalance({ address, query: { enabled: !!address } });

  const { data: bounties, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAll", args: [BigInt(30)], query: { refetchInterval: 10000 } });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: hash, isPending, writeContract, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (isSuccess && !done) { setDone(true); refetch(); setTitle(""); setDesc(""); setProof(""); setClaimId(""); setTimeout(() => setDone(false), 3000); }
  const isLoading = isPending || isConfirming;

  const list = (bounties as any[]) ?? [];
  const rewardBig = (() => { try { return parseEther(reward); } catch { return 0n; } })();

  return (
    <div className="min-h-screen bg-[#080b14]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 z-50 bg-[#080b14]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎯</span>
          <span className="font-bold text-white text-lg">Bounty<span style={{ color: AC }}>Hunt</span></span>
          <span className="hidden sm:block text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700">Arc Testnet</span>
        </div>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
      </header>
      <main className="relative z-10 max-w-xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🎯</div>
          <h1 className="text-4xl font-black text-white mb-3">Bounty<span style={{ color: AC }}>Hunt</span></h1>
          <p className="text-slate-400 text-sm">Post USDC bounties for tasks. First to claim wins the reward.</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-800/60 px-4 py-2 rounded-full border border-slate-700 text-slate-400 text-sm">{total?.toString() ?? "0"} bounties · Bal: {bal ? parseFloat(formatEther(bal.value)).toFixed(2) : "—"} USDC</div>
        </div>

        <div className="flex bg-slate-900/60 rounded-xl p-1 mb-5 border border-white/8">
          {(["all", "create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t ? "text-white" : "text-slate-400 hover:text-white"}`} style={tab === t ? { background: AC } : {}}>{t === "all" ? "🎯 All Bounties" : "✚ Post Bounty"}</button>)}
        </div>

        {tab === "create" && (
          !isConnected ? <div className="text-center py-8 text-slate-500">Connect wallet to post bounties</div> : (
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 mb-5">
              <h2 className="font-bold text-white mb-4">Post a Bounty</h2>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Task title *" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none mb-2" />
              <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Describe the task, requirements, and how to prove completion..." rows={3} className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm outline-none resize-none mb-2" />
              <div className="mb-3"><label className="text-xs text-slate-400 block mb-1">Reward (USDC)</label><input type="number" value={reward} onChange={e => setReward(e.target.value)} step="0.1" min="0.01" className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm outline-none" /></div>
              {done ? <div className="py-3 text-center rounded-xl font-bold text-sm" style={{ background: `${AC}20`, color: AC }}>🎯 Bounty posted!</div>
                : <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [title, desc], value: rewardBig })} disabled={isLoading || !title || rewardBig === 0n} className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: AC }}>{isLoading ? (isPending ? "Confirm..." : "Posting...") : `🎯 Post Bounty (${reward} USDC)`}</button>}
              {error && <p className="mt-2 text-red-400 text-xs text-center">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
            </div>
          )
        )}

        {tab === "all" && (
          <>
            {isConnected && (
              <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 mb-4">
                <h3 className="text-sm font-bold text-white mb-2">Claim a Bounty</h3>
                <div className="flex gap-2">
                  <input type="number" value={claimId} onChange={e => setClaimId(e.target.value)} placeholder="Bounty ID" className="w-24 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none" />
                  <input value={proof} onChange={e => setProof(e.target.value)} placeholder="Proof URL or description" className="flex-1 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm outline-none" />
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "claim", args: [BigInt(claimId || "0"), proof] })} disabled={isLoading || !claimId || !proof} className="px-4 py-2 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: "#22c55e" }}>Claim</button>
                </div>
                {done && <p className="mt-2 text-green-400 text-xs text-center">🎉 Bounty claimed!</p>}
                {error && <p className="mt-2 text-red-400 text-xs">{error.message?.includes("User rejected") ? "Cancelled" : error.message?.slice(0, 80)}</p>}
              </div>
            )}
            <div className="space-y-3">
              {list.map((b: any, i: number) => (
                <div key={i} className="bg-slate-900/60 border border-white/8 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div><span className="text-xs px-2 py-0.5 rounded-full font-semibold mr-2" style={{ background: STATUS_COLORS[b.status] + "25", color: STATUS_COLORS[b.status] }}>{STATUS[b.status]}</span><span className="text-white font-bold text-sm">{b.title}</span></div>
                    <span className="font-bold text-sm shrink-0" style={{ color: AC }}>{parseFloat(formatEther(b.reward)).toFixed(2)} USDC</span>
                  </div>
                  <p className="text-slate-400 text-xs mb-2 line-clamp-2">{b.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 text-xs">by {shortAddr(b.creator)} · #{b.id.toString()}</span>
                    <span className="text-slate-600 text-xs">{formatDistanceToNow(Number(b.createdAt))}</span>
                  </div>
                  {b.status === 1 && b.proof && <div className="mt-2 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg"><p className="text-blue-400 text-xs">Proof: {b.proof}</p></div>}
                  {b.status === 0 && isConnected && address?.toLowerCase() === b.creator?.toLowerCase() && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "cancel", args: [b.id] })} className="mt-2 text-xs text-slate-500 hover:text-red-400 transition-all">Cancel & Refund</button>
                  )}
                </div>
              ))}
              {list.length === 0 && <div className="text-center py-10 text-slate-500">No bounties yet — post the first one!</div>}
            </div>
          </>
        )}
        <footer className="mt-10 text-center text-xs text-slate-600"><p>BountyHunt · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noreferrer" className="hover:text-slate-400">{ADDR.slice(0,6)}...{ADDR.slice(-4)}</a> · Chain {arcTestnet.id}</p></footer>
      </main>
    </div>
  );
}
