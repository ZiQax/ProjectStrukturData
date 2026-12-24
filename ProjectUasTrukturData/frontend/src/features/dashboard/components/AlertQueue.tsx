import { Alert } from "../../../api";
import { Button } from "../../../components/ui/Button";
import { StatusTag } from "../../../components/ui/StatusTag";
import { formatTime } from "../../../utils/format";

type AlertQueueProps = {
  alerts: Alert[];
  onProcessNext: () => void;
};

export function AlertQueue({ alerts, onProcessNext }: AlertQueueProps) {
  return (
    <aside className="alerts-column" id="alerts">
      <div className="alerts-header">
        <div>
          <p className="eyebrow">FIFO · MASUK PERTAMA</p>
          <h2>Antrean peringatan <span className="queue-count">{alerts.length}</span></h2>
        </div>
        <span className="queue-glyph" aria-hidden="true">↘</span>
      </div>
      {alerts.length ? (
        <>
          <ol className="alert-list">
            {alerts.slice(0, 5).map((alert, index) => (
              <li className={`alert-item ${index === 0 ? "alert-first" : ""}`} key={alert.id}>
                <div className={`alert-marker ${alert.severity === "Penting" ? "marker-critical" : "marker-warning"}`}>{index + 1}</div>
                <div className="alert-body">
                  <div className="alert-title-row"><strong>{alert.sensor_name}</strong><StatusTag status={alert.severity} compact /></div>
                  <p>{alert.message}</p>
                  <p className="alert-suggestion">{alert.suggestion}</p>
                  <small>{alert.plot_name} · {formatTime(alert.created_at)}</small>
                </div>
              </li>
            ))}
          </ol>
          <div className="queue-footer">
            <p>{alerts.length > 5 ? `Menampilkan 5 dari ${alerts.length} peringatan antrean.` : "Peringatan diproses sesuai urutan kedatangan."}</p>
            <Button variant="quiet" wide onClick={onProcessNext}>Tinjau peringatan terdepan <span aria-hidden="true">→</span></Button>
            <small className="integration-note">{alerts[0]?.channel_status}. WhatsApp, email, dan Telegram belum aktif.</small>
          </div>
        </>
      ) : (
        <div className="alerts-empty">
          <span className="clear-orbit" aria-hidden="true">✓</span>
          <strong>Antrean bersih</strong>
          <p>Belum ada kondisi yang perlu ditinjau.</p>
        </div>
      )}
    </aside>
  );
}
