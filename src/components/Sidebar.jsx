import React from "react";
import {
  IconHome,
  IconBrowse,
  IconDiscover,
  IconRandom,
  IconLatest,
  IconSchedule,
  IconDiscord,
  IconSearch,
  IconPlus
} from "../components/Icons.jsx";

import { fmt } from "../services/api.js";

const IMG_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E";

export default function Sidebar({ page, setPage, onSearch }) {
  const nav = [
    { id: "home", label: "Home", Icon: IconHome },
    { id: "browse", label: "Browse", Icon: IconBrowse },
    { id: "discover", label: "Discover", Icon: IconDiscover },
    { id: "random", label: "Random", Icon: IconRandom },
    { id: "latest", label: "Latest Episodes", Icon: IconLatest },
    { id: "schedule", label: "Schedule", Icon: IconSchedule },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">T</div>
        <div>
          <div className="sidebar-logo-text">Toast</div>
          <div className="sidebar-logo-sub">Platform</div>
        </div>
      </div>

      <div
        className="sidebar-search"
        onClick={onSearch}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === "Enter" && onSearch()}
      >
        <IconSearch size={13} style={{ color: "var(--text3)", flexShrink: 0 }} />
        <input
          placeholder="Search Shows..."
          readOnly
          style={{ cursor: "pointer", fontSize: 12 }}
        />
        <span className="sidebar-search-kbd">/</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Main</div>
        {nav.map(({ id, label, Icon }) => (
          <div
            key={id}
            className={`nav-item${page === id ? " active" : ""}`}
            onClick={() => setPage(id)}
          >
            <Icon className="nav-icon" size={15} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Community</div>
        <div className="nav-item" style={{ opacity: 0.5, cursor: "not-allowed" }}>
          <IconDiscord className="nav-icon" size={15} />
          <span>Discord (Disabled For Now)</span>
        </div>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Misc</div>
        {["FAQ", "Terms of Service", "Privacy Policy"].map(label => (
          <div key={label} className="nav-item">
            <span style={{ width: 15, height: 15 }} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-request">
          <span>Request Series</span>
          <IconPlus size={14} />
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">G</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 500 }}>Guest</div>
            <div style={{ fontSize: 10, color: "var(--text3)" }}>N/A</div>
          </div>
        </div>
      </div>
    </aside>
  );
}