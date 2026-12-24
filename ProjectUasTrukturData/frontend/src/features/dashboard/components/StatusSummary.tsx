import { DashboardData } from "../../../api";
import { Card } from "../../../components/ui/Card";

type StatusSummaryProps = {
  dashboard: DashboardData | null;
};

export function StatusSummary({ dashboard }: StatusSummaryProps) {
  return (
    <section className="overview-section" aria-labelledby="overview-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">KONDISI LAHAN</p>
          <h1 id="overview-title">Ringkasan pemantauan</h1>
        </div>
        <span className="last-updated"><span className="live-dot" />Diperbarui otomatis tiap 20 detik</span>
      </div>

      <Card className="status-strip" aria-label="Ringkasan status sensor">
        <div className="status-total">
          <strong>{dashboard?.sensor_count ?? "—"}</strong>
          <span>sensor aktif</span>
        </div>
        <div className="status-item">
          <span className="status-indicator status-critical" />
          <span>Penting</span><strong>{dashboard?.critical_count ?? "—"}</strong>
        </div>
        <div className="status-item">
          <span className="status-indicator status-warning" />
          <span>Waspada</span><strong>{dashboard?.warning_count ?? "—"}</strong>
        </div>
        <div className="status-item">
          <span className="status-indicator status-normal" />
          <span>Normal</span><strong>{dashboard?.normal_count ?? "—"}</strong>
        </div>
        <div className="status-summary-note">
          {dashboard?.critical_count
            ? "Ada kondisi yang perlu diperiksa."
            : dashboard?.warning_count
              ? "Beberapa kondisi perlu dipantau."
              : dashboard?.sensor_count
                ? "Kondisi sensor dalam batas aman."
                : "Tambahkan sensor untuk memulai."}
        </div>
      </Card>
    </section>
  );
}
