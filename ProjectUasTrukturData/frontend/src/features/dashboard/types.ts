export type SensorDraft = {
  name: string;
  plot_name: string;
  metric: string;
  value: string;
  unit: string;
  threshold_min: string;
  threshold_max: string;
  battery: string;
};

export const metricOptions = [
  { value: "moisture", label: "Kelembapan tanah", unit: "%" },
  { value: "water_level", label: "Tinggi air", unit: "cm" },
  { value: "ph", label: "pH tanah", unit: "pH" },
  { value: "nitrogen", label: "Nitrogen", unit: "mg/kg" },
];

export const emptyDraft: SensorDraft = {
  name: "",
  plot_name: "",
  metric: "moisture",
  value: "",
  unit: "%",
  threshold_min: "",
  threshold_max: "",
  battery: "100",
};
