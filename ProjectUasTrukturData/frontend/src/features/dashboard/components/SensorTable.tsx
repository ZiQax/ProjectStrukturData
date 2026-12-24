import { Sensor } from "../../../api";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { StatusTag } from "../../../components/ui/StatusTag";
import { formatValue } from "../../../utils/format";

type SensorTableProps = {
  sensors: Sensor[];
  query: string;
  busy: boolean;
  onCreate: () => void;
  onSeedDemo: () => void;
  onEdit: (sensor: Sensor) => void;
  onRemove: (sensor: Sensor) => void;
};

export function SensorTable({ sensors, query, busy, onCreate, onSeedDemo, onEdit, onRemove }: SensorTableProps) {
  if (!sensors.length) {
    return (
      <div className="empty-state">
        <span className="empty-mark" aria-hidden="true">＋</span>
        <h3>{query ? "Sensor tidak ditemukan" : "Belum ada data sensor"}</h3>
        <p>{query ? "Coba nama atau ID lain." : "Mulai dengan sensor Anda sendiri atau muat data simulasi untuk menjelajahi dashboard."}</p>
        {!query && (
          <div className="empty-actions">
            <Button onClick={onCreate}>Tambah sensor</Button>
            <Button variant="quiet" onClick={onSeedDemo} disabled={busy}>{busy ? "Memuat..." : "Isi 6 data simulasi"}</Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="sensor-table">
        <thead><tr><th>Sensor / petak</th><th>Pembacaan</th><th>Status</th><th>Tren 24 data</th><th>Baterai</th><th><span className="sr-only">Aksi</span></th></tr></thead>
        <tbody>
          {sensors.map((sensor) => (
            <tr key={sensor.id}>
              <td>
                <div className="sensor-name">{sensor.name}</div>
                <div className="sensor-meta">{sensor.id} <span>·</span> {sensor.plot_name}</div>
              </td>
              <td>
                <div className="reading-value">{formatValue(sensor.value)} <small>{sensor.unit}</small></div>
                <div className="sensor-meta">{sensor.metric_label}, batas {formatValue(sensor.threshold_min)}–{formatValue(sensor.threshold_max)}</div>
              </td>
              <td><StatusTag status={sensor.status} /></td>
              <td><TrendChart values={sensor.history} trend={sensor.trend} /></td>
              <td><Battery value={sensor.battery} /></td>
              <td>
                <div className="row-actions">
                  <IconButton onClick={() => onEdit(sensor)} aria-label={`Ubah ${sensor.name}`} title="Ubah">✎</IconButton>
                  <IconButton className="danger-action" onClick={() => onRemove(sensor)} aria-label={`Hapus ${sensor.name}`} title="Hapus">⌫</IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrendChart({ values, trend }: { values: number[]; trend: Sensor["trend"] }) {
  const width = 74;
  const height = 28;
  const points = values.length < 2 ? [0, ...values] : values;
  const low = Math.min(...points);
  const high = Math.max(...points);
  const spread = high - low || 1;
  const coords = points.map((value, index) => {
    const x = points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
    const y = height - 3 - ((value - low) / spread) * (height - 7);
    return `${x},${y}`;
  }).join(" ");
  const color = trend === "turun" ? "var(--trend-down)" : trend === "naik" ? "var(--trend-up)" : "var(--trend-flat)";
  const [lastX, lastY] = coords.split(" ").at(-1)?.split(",") ?? [];

  return (
    <div className="trend-cell" aria-label={`Tren ${trend}`}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Grafik tren ${trend}`}>
        <polyline points={coords} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={lastX} cy={lastY} r="2.5" fill={color} />
      </svg>
      <span className={`trend-label ${trend}`}>{trend}</span>
    </div>
  );
}

function Battery({ value }: { value: number }) {
  const state = value <= 10 ? "battery-low" : value <= 20 ? "battery-mid" : "";
  return <div className="battery-cell"><span className={`battery-track ${state}`}><span style={{ width: `${value}%` }} /></span><span>{value}%</span></div>;
}
