import { Sensor } from "../../../api";
import { SensorTable } from "./SensorTable";

type SensorSectionProps = {
  sensors: Sensor[];
  sensorCount: number;
  query: string;
  sortBy: string;
  busy: boolean;
  onQueryChange: (query: string) => void;
  onSortChange: (sortBy: string) => void;
  onCreate: () => void;
  onSeedDemo: () => void;
  onEdit: (sensor: Sensor) => void;
  onRemove: (sensor: Sensor) => void;
};

export function SensorSection({
  sensors,
  sensorCount,
  query,
  sortBy,
  busy,
  onQueryChange,
  onSortChange,
  onCreate,
  onSeedDemo,
  onEdit,
  onRemove,
}: SensorSectionProps) {
  return (
    <div className="sensor-column" id="sensors">
      <div className="section-heading table-heading">
        <div>
          <p className="eyebrow">DATA LAPANGAN</p>
          <h2>Sensor lahan <span className="heading-count">{sensorCount}</span></h2>
        </div>
        <div className="table-controls">
          <label className="search-field">
            <span className="sr-only">Cari sensor</span>
            <span aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Cari nama atau ID" />
          </label>
          <label className="sort-select">
            <span className="sr-only">Urutkan sensor</span>
            <select value={sortBy} onChange={(event) => onSortChange(event.target.value)}>
              <option value="status">Urutkan: status</option>
              <option value="name">Urutkan: nama</option>
              <option value="latest">Urutkan: terbaru</option>
              <option value="battery">Urutkan: baterai</option>
            </select>
          </label>
        </div>
      </div>

      <SensorTable
        sensors={sensors}
        query={query}
        busy={busy}
        onCreate={onCreate}
        onSeedDemo={onSeedDemo}
        onEdit={onEdit}
        onRemove={onRemove}
      />
    </div>
  );
}
