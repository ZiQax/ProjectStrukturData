import { useEffect, useState } from "react";
import { User } from "../../../api";
import { BrandMark } from "../../../components/ui/BrandMark";
import { IconButton } from "../../../components/ui/IconButton";

type SidebarProps = {
  user: User;
  alertCount: number;
  onLogout: () => void;
};

export function Sidebar({ user, alertCount, onLogout }: SidebarProps) {
  const [activeModule, setActiveModule] = useState("overview");

  useEffect(() => {
    const modules = ["sensors", "alerts"]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    if (!("IntersectionObserver" in window)) return;

    const visibleModules = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleModules.set(entry.target.id, entry.intersectionRatio);
          else visibleModules.delete(entry.target.id);
        });

        const active = Array.from(visibleModules.entries())
          .sort((first, second) => second[1] - first[1])[0]?.[0];
        setActiveModule(active ?? "overview");
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: [0, 0.25, 0.6] },
    );

    modules.forEach((module) => observer.observe(module));
    return () => observer.disconnect();
  }, []);

  return (
    <aside className="sidebar">
      <a className="brand-lockup" href="#overview" aria-label="NiskalaFarm Monitor, ringkasan">
        <BrandMark />
        <span>NiskalaFarm<small>MONITOR</small></span>
      </a>
      <p className="nav-caption">PEMANTAUAN</p>
      <nav className="side-nav" aria-label="Navigasi utama">
        <a className={`nav-link ${activeModule === "overview" ? "active" : ""}`} href="#overview" aria-current={activeModule === "overview" ? "location" : undefined}><span className="nav-glyph glyph-grid" />Ringkasan</a>
        <a className={`nav-link ${activeModule === "sensors" ? "active" : ""}`} href="#sensors" aria-current={activeModule === "sensors" ? "location" : undefined}><span className="nav-glyph glyph-wave" />Sensor lahan</a>
        <a className={`nav-link ${activeModule === "alerts" ? "active" : ""}`} href="#alerts" aria-current={activeModule === "alerts" ? "location" : undefined}>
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
