import { User } from "../../../api";
import { BrandMark } from "../../../components/ui/BrandMark";
import { IconButton } from "../../../components/ui/IconButton";

type SidebarProps = {
  user: User;
  alertCount: number;
  onLogout: () => void;
};

export function Sidebar({ user, alertCount, onLogout }: SidebarProps) {
  return (
    <aside className="sidebar">
      <a className="brand-lockup" href="#overview" aria-label="NiskalaFarm Monitor, ringkasan">
        <BrandMark />
        <span>NiskalaFarm<small>MONITOR</small></span>
      </a>
      <p className="nav-caption">PEMANTAUAN</p>
      <nav className="side-nav" aria-label="Navigasi utama">
        <a className="nav-link active" href="#overview"><span className="nav-glyph glyph-grid" />Ringkasan</a>
        <a className="nav-link" href="#sensors"><span className="nav-glyph glyph-wave" />Sensor lahan</a>
        <a className="nav-link" href="#alerts">
          <span className="nav-glyph glyph-bell" />Peringatan <span className="nav-count">{alertCount}</span>
        </a>
      </nav>
      <div className="sidebar-bottom">
        <div className="data-source">
          <span className="source-dot" />
          <div><strong>Mode demonstrasi</strong><small>Data simulasi & manual</small></div>
        </div>
        <div className="user-row">
          <span className="avatar">{user.email.slice(0, 1).toUpperCase()}</span>
          <span className="user-email" title={user.email}>{user.email}</span>
          <IconButton className="logout-button" onClick={onLogout} aria-label="Keluar" title="Keluar">↗</IconButton>
        </div>
      </div>
    </aside>
  );
}
