import type { ConnectionStatus } from "./store";

const VIEW: Record<ConnectionStatus, { dot: string; label: string }> = {
  online: { dot: "🟢", label: "Online" },
  reconnecting: { dot: "🟡", label: "Reconnecting…" },
  offline: { dot: "🔴", label: "Offline" },
};

export function ConnectionIndicator({ status }: { status: ConnectionStatus }) {
  const { dot, label } = VIEW[status];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full bg-(--card) px-3 py-1 text-sm"
      role="status"
    >
      <span aria-hidden>{dot}</span>
      {label}
    </span>
  );
}
