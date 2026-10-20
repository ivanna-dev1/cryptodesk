import type { ConnectionStatus } from "./store";

const VIEW: Record<ConnectionStatus, { dot: string; label: string }> = {
  online: { dot: "🟢", label: "Онлайн" },
  reconnecting: { dot: "🟡", label: "Перепідключення…" },
  offline: { dot: "🔴", label: "Офлайн" },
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
