import { User } from "../../../api";
import { Button } from "../../../components/ui/Button";

type DashboardHeaderProps = {
  date: string;
  user: User;
  canUndo: boolean;
  onUndo: () => void;
  onCreate: () => void;
};

export function DashboardHeader({ date, user, canUndo, onUndo, onCreate }: DashboardHeaderProps) {
  return (
    <header className="topline">
      <div>
        <p className="eyebrow">{date}</p>
        <p className="welcome-line">Selamat bertani, <strong>{user.email.split("@")[0]}</strong></p>
      </div>
      <div className="top-actions">
        {canUndo && (
          <Button variant="quiet" onClick={onUndo}>↶ <span>Batalkan aksi</span></Button>
        )}
        <Button onClick={onCreate}>＋ <span>Tambah sensor</span></Button>
      </div>
    </header>
  );
}
