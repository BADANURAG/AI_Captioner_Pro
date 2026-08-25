import React from "react";
import { Loader2 } from "lucide-react";

interface AppLoadingScreenProps {
  destination: "home" | "editor";
  progress?: number;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({ destination, progress = 0 }) => {
  const readyProgress = Math.max(8, Math.min(92, progress));

  return (
    <main
      aria-live="polite"
      aria-busy="true"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-app)",
        color: "var(--text-primary)",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <section style={{ width: "min(360px, calc(100vw - 40px))", padding: "24px", border: "1px solid var(--border-default)", borderRadius: "10px", background: "var(--bg-panel)", boxShadow: "0 18px 50px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <Loader2 size={18} className="animate-spin" color="var(--accent-amber)" />
          <strong style={{ fontSize: "13px" }}>{destination === "editor" ? "Preparing editor workspace" : "Returning to Home"}</strong>
        </div>
        <div style={{ color: "var(--text-secondary)", fontSize: "11px", marginBottom: "10px" }}>
          Establishing media, caption, and timeline connections...
        </div>
        <div style={{ height: "6px", overflow: "hidden", borderRadius: "3px", background: "var(--bg-surface)" }}>
          <div style={{ width: `${readyProgress}%`, height: "100%", background: "var(--accent-amber)" }} />
        </div>
      </section>
    </main>
  );
};
