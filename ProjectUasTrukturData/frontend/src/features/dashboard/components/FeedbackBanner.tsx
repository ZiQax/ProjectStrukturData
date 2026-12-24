import { IconButton } from "../../../components/ui/IconButton";

type FeedbackBannerProps = {
  error: string;
  notice: string;
  onDismiss: () => void;
};

export function FeedbackBanner({ error, notice, onDismiss }: FeedbackBannerProps) {
  if (!error && !notice) return null;

  return (
    <div className={`feedback ${error ? "feedback-error" : "feedback-success"}`} role={error ? "alert" : "status"}>
      <span>{error || notice}</span>
      <IconButton className="feedback-close" onClick={onDismiss} aria-label="Tutup pesan">×</IconButton>
    </div>
  );
}
