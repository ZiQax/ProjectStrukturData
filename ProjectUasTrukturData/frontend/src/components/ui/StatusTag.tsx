import { Alert, Sensor } from "../../api";

type StatusTagProps = {
  status: Sensor["status"] | Alert["severity"];
  compact?: boolean;
};

export function StatusTag({ status, compact = false }: StatusTagProps) {
  const statusClass = status === "Penting" ? "critical" : status === "Waspada" ? "warning" : "normal";

  return (
    <span className={`status-tag ${statusClass} ${compact ? "compact" : ""}`}>
      <span />
      {status}
    </span>
  );
}
