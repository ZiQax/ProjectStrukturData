import { FormEventHandler } from "react";
import { IconButton } from "../../../components/ui/IconButton";
import { Button } from "../../../components/ui/Button";
import { metricOptions, SensorDraft } from "../types";

type SensorEditorProps = {
  draft: SensorDraft;
  editing: string | null;
  busy: boolean;
  onClose: () => void;
  onChange: (key: keyof SensorDraft, value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function SensorEditor({ draft, editing, busy, onClose, onChange, onSubmit }: SensorEditorProps) {
  return (
    <form className="sensor-editor" id="sensor-editor" onSubmit={onSubmit}>
      <div className="editor-heading">
        <div>
          <p className="eyebrow">{editing ? "UBAH DATA" : "SENSOR BARU"}</p>
          <h3 id="sensor-editor-title">{editing ? "Perbarui sensor" : "Tambahkan sensor lahan"}</h3>
        </div>
        <IconButton type="button" aria-label="Tutup formulir" onClick={onClose}>×</IconButton>
      </div>
      <div className="form-grid">
        <label>Nama sensor<input value={draft.name} onChange={(event) => onChange("name", event.target.value)} minLength={2} maxLength={80} required placeholder="Contoh: Kelembapan utara" /></label>
        <label>Nama petak<input value={draft.plot_name} onChange={(event) => onChange("plot_name", event.target.value)} maxLength={80} required placeholder="Contoh: Petak utara" /></label>
        <label>Jenis pengukuran
          <select
            value={draft.metric}
            onChange={(event) => {
              const option = metricOptions.find((item) => item.value === event.target.value);
              onChange("metric", event.target.value);
              if (option) onChange("unit", option.unit);
            }}
          >
            {metricOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label>Nilai terkini<input type="number" step="any" value={draft.value} onChange={(event) => onChange("value", event.target.value)} required /></label>
        <label>Batas minimum<input type="number" step="any" value={draft.threshold_min} onChange={(event) => onChange("threshold_min", event.target.value)} required /></label>
        <label>Batas maksimum<input type="number" step="any" value={draft.threshold_max} onChange={(event) => onChange("threshold_max", event.target.value)} required /></label>
        <label>Baterai (%)<input type="number" min="0" max="100" value={draft.battery} onChange={(event) => onChange("battery", event.target.value)} required /></label>
        <label>Satuan<input value={draft.unit} onChange={(event) => onChange("unit", event.target.value)} maxLength={12} required /></label>
      </div>
      <div className="editor-actions">
        <Button type="button" variant="quiet" onClick={onClose}>Batal</Button>
        <Button disabled={busy}>{busy ? "Menyimpan..." : editing ? "Simpan perubahan" : "Simpan sensor"}</Button>
      </div>
    </form>
  );
}
