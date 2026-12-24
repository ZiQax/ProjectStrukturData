import { FormEventHandler } from "react";
import { Sensor } from "../../../api";
import { SensorDraft } from "../types";
import { SensorEditor } from "./SensorEditor";
import { SensorTable } from "./SensorTable";

type SensorSectionProps = {
  sensors: Sensor[];
  sensorCount: number;
  query: string;
  sortBy: string;
  draft: SensorDraft;
  editing: string | null;
  formOpen: boolean;
  busy: boolean;
  onQueryChange: (query: string) => void;
  onSortChange: (sortBy: string) => void;
  onDraftChange: (key: keyof SensorDraft, value: string) => void;
  onFormSubmit: FormEventHandler<HTMLFormElement>;
  onFormClose: () => void;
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
  draft,
  editing,
  formOpen,
  busy,
  onQueryChange,
  onSortChange,
  onDraftChange,
  onFormSubmit,
  onFormClose,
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

      {formOpen && (
        <SensorEditor
          draft={draft}
          editing={editing}
          busy={busy}
          onClose={onFormClose}
          onChange={onDraftChange}
          onSubmit={onFormSubmit}
        />
      )}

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
