export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    let message = `Permintaan gagal (${response.status}).`;
    try {
      const body = (await response.json()) as {
        detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>;
      };
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail)) {
        const issues = body.detail.map((issue) => {
          const field = issue.loc?.filter((part) => part !== "body").at(-1);
          return field ? `${field}: ${issue.msg ?? "input tidak valid"}` : issue.msg;
        }).filter(Boolean);
        message = `Data tidak valid${issues.length ? `: ${issues.join("; ")}` : "."}`;
      }
    } catch {
      message = `Permintaan gagal (${response.status}). Server tidak mengirim pesan yang dapat dibaca.`;
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type User = {
  id: number;
  email: string;
  role: "farmer" | "admin";
};

export type Sensor = {
  id: string;
  name: string;
  plot_name: string;
  metric: string;
  metric_label: string;
  value: number;
  unit: string;
  threshold_min: number;
  threshold_max: number;
  battery: number;
  history: number[];
  trend: "naik" | "turun" | "stabil";
  status: "Normal" | "Waspada" | "Penting";
  updated_at: string;
};

export type Alert = {
  id: string;
  sensor_id: string;
  sensor_name: string;
  plot_name: string;
  severity: "Penting" | "Waspada";
  message: string;
  suggestion: string;
  created_at: string;
  channel_status: string;
};

export type DashboardData = {
  sensor_count: number;
  critical_count: number;
  warning_count: number;
  normal_count: number;
  queued_alerts: number;
  undo_available: boolean;
};
