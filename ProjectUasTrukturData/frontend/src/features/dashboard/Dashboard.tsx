import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { api, Alert, ApiError, DashboardData, Sensor, User } from "../../api";
import { SensorDraft, emptyDraft } from "./types";
import { Modal } from "../../components/ui/Modal";
import { AlertQueue } from "./components/AlertQueue";
import { DashboardHeader } from "./components/DashboardHeader";
import { FeedbackBanner } from "./components/FeedbackBanner";
import { PageFooter } from "./components/PageFooter";
import { SensorEditor } from "./components/SensorEditor";
import { SensorSection } from "./components/SensorSection";
import { Sidebar } from "./components/Sidebar";
import { StatusSummary } from "./components/StatusSummary";

type DashboardProps = {
  user: User;
  onLogout: () => void;
};

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("status");
  const [draft, setDraft] = useState<SensorDraft>(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const [overview, queue] = await Promise.all([
        api<DashboardData & { sensors: Sensor[] }>("/dashboard"),
        api<Alert[]>("/alerts"),
      ]);
      setDashboard(overview);
      setAlerts(queue);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      else setError(reason instanceof Error ? reason.message : "Data tidak dapat dimuat.");
    }
  }, [onLogout]);

  const loadSensors = useCallback(async () => {
    const params = new URLSearchParams({
      sort_by: sortBy,
      direction: sortBy === "latest" ? "desc" : "asc",
    });
    if (query.trim()) params.set("q", query.trim());
    try {
      setSensors(await api<Sensor[]>(`/sensors?${params.toString()}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Daftar sensor tidak dapat dimuat.");
    }
  }, [query, sortBy]);

  const refresh = useCallback(async () => {
    await Promise.all([loadOverview(), loadSensors()]);
  }, [loadOverview, loadSensors]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 20_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const formattedDate = useMemo(
    () => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()),
    [],
  );

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      onLogout();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Anda belum dapat keluar.");
    }
  }

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft);
    setError("");
    setFormOpen(true);
  }

  function startEdit(sensor: Sensor) {
    setEditing(sensor.id);
    setDraft({
      name: sensor.name,
      plot_name: sensor.plot_name,
      metric: sensor.metric,
      value: String(sensor.value),
      unit: sensor.unit,
      threshold_min: String(sensor.threshold_min),
      threshold_max: String(sensor.threshold_max),
      battery: String(sensor.battery),
    });
    setError("");
    setFormOpen(true);
  }

  async function saveSensor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      ...draft,
      value: Number(draft.value),
      threshold_min: Number(draft.threshold_min),
      threshold_max: Number(draft.threshold_max),
      battery: Number(draft.battery),
    };
    try {
      await api(`/sensors${editing ? `/${editing}` : ""}`, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      setNotice(editing ? "Perubahan sensor disimpan." : "Sensor baru ditambahkan.");
      setFormOpen(false);
      setEditing(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sensor tidak dapat disimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function removeSensor(sensor: Sensor) {
    if (!window.confirm(`Hapus ${sensor.name}? Anda dapat membatalkan aksi terakhir.`)) return;
    setError("");
    try {
      await api(`/sensors/${sensor.id}`, { method: "DELETE" });
      setNotice(`${sensor.name} dihapus. Aksi ini dapat dibatalkan.`);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sensor tidak dapat dihapus.");
    }
  }

  async function undo() {
    setError("");
    try {
      const result = await api<{ message: string }>("/undo", { method: "POST" });
      setNotice(result.message);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Aksi tidak dapat dibatalkan.");
    }
  }

  async function seedDemo() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ message: string }>("/demo/seed", { method: "POST" });
      setNotice(result.message);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Data contoh tidak dapat dimuat.");
    } finally {
      setBusy(false);
    }
  }

  async function processAlert() {
    setError("");
    try {
      await api("/alerts/process-next", { method: "POST" });
      setNotice("Peringatan terdepan ditandai telah ditinjau.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Antrean tidak dapat diproses.");
    }
  }

  function updateDraft(key: keyof SensorDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} alertCount={alerts.length} onLogout={() => void logout()} />
      <main className="main-content" id="overview">
        <DashboardHeader
          date={formattedDate}
          user={user}
          canUndo={Boolean(dashboard?.sensor_count)}
          onUndo={() => void undo()}
          onCreate={startCreate}
        />
        <FeedbackBanner
          error={error}
          notice={notice}
          onDismiss={() => { setError(""); setNotice(""); }}
        />
        <StatusSummary dashboard={dashboard} />
        <section className="work-area" aria-label="Sensor dan peringatan">
          <SensorSection
            sensors={sensors}
            sensorCount={dashboard?.sensor_count ?? 0}
            query={query}
            sortBy={sortBy}
            busy={busy}
            onQueryChange={setQuery}
            onSortChange={setSortBy}
            onCreate={startCreate}
            onSeedDemo={() => void seedDemo()}
            onEdit={startEdit}
            onRemove={(sensor) => void removeSensor(sensor)}
          />
          <AlertQueue alerts={alerts} onProcessNext={() => void processAlert()} />
        </section>
        <PageFooter />
      </main>
      <Modal
        open={formOpen}
        labelledBy="sensor-editor-title"
        onClose={() => setFormOpen(false)}
      >
        <SensorEditor
          draft={draft}
          editing={editing}
          busy={busy}
          onClose={() => setFormOpen(false)}
          onChange={updateDraft}
          onSubmit={saveSensor}
        />
      </Modal>
    </div>
  );
}
