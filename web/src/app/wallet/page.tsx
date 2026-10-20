import { Wallet } from "@/features/wallet/Wallet";

export default function WalletPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Wallet</h1>
      <p className="text-sm text-foreground/60">MetaMask · Sepolia test network</p>
      <Wallet />
    </section>
  );
}
