import React, { useState, useMemo } from "react";
import { CaptionTemplate, BUILTIN_TEMPLATES } from "../../data/templatesData";
import { StyleConfig } from "../../types";
import { normalizeTemplateConfig, UniversalTemplateConfig } from "../../services/subtitleEngine";

interface TemplatesTabProps {
  activeTemplateId: string | null;
  currentConfig: StyleConfig;
  onApplyTemplate: (template: CaptionTemplate) => void;
  onUpdateActiveConfig: (updated: Partial<StyleConfig>) => void;
  onRemoveStyle: () => void;
  onSaveCustomPreset: (presetName: string) => void;
  customPresets: CaptionTemplate[];
}

export const TemplatesTab: React.FC<TemplatesTabProps> = ({
  activeTemplateId,
  currentConfig: rawConfig,
  onApplyTemplate,
  onUpdateActiveConfig,
  onRemoveStyle,
  onSaveCustomPreset,
  customPresets = [],
}) => {
  const currentConfig: UniversalTemplateConfig = normalizeTemplateConfig(rawConfig);
  const [subTab, setSubTab] = useState<"builtin" | "presets">("builtin");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState("");

  const displayedTemplates = useMemo(() => {
    const list = subTab === "builtin" ? BUILTIN_TEMPLATES : customPresets;
    if (!searchQuery.trim()) return list;
    return list.filter((t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [subTab, customPresets, searchQuery]);

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetNameInput.trim()) return;
    onSaveCustomPreset(presetNameInput.trim());
    setPresetNameInput("");
    setIsSaveModalOpen(false);
    setSubTab("presets");
  };

  return (
    <div style={{ width: "100%", backgroundColor: "#141517", color: "#F4F4F5", fontSize: "12px", fontFamily: "Inter, sans-serif", userSelect: "none", display: "flex", flexDirection: "column", height: "100%", overflowY: "auto", padding: "14px", gap: "14px", boxSizing: "border-box" }}>
      
      {/* ── Sub-tab Switcher ── */}
      <div style={{ display: "flex", background: "#0C0D0E", padding: "2px", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <button
          onClick={() => setSubTab("builtin")}
          style={{
            flex: 1,
            padding: "6px 0",
            borderRadius: "4px",
            fontSize: "11px",
            fontWeight: "700",
            border: "none",
            background: subTab === "builtin" ? "#1C1D21" : "transparent",
            color: subTab === "builtin" ? "#F59E0B" : "#71717A",
            cursor: "pointer",
            transition: "all 0.15s ease-out",
          }}
        >
          Built-In Templates
        </button>
        <button
          onClick={() => setSubTab("presets")}
          style={{
            flex: 1,
            padding: "6px 0",
            borderRadius: "4px",
            fontSize: "11px",
            fontWeight: "700",
            border: "none",
            background: subTab === "presets" ? "#1C1D21" : "transparent",
            color: subTab === "presets" ? "#F59E0B" : "#71717A",
            cursor: "pointer",
            transition: "all 0.15s ease-out",
          }}
        >
          My Presets
        </button>
      </div>

      {/* ── Search & Save Bar ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div style={{ position: "relative", flex: 1 }}>
          <input
            type="text"
            placeholder="Find a template..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              backgroundColor: "#0C0D0E",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: "6px",
              padding: "6px 24px 6px 10px",
              fontSize: "11px",
              color: "#FFF",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              style={{ position: "absolute", right: "6px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#71717A", cursor: "pointer", fontSize: "11px" }}
            >
              ✕
            </button>
          )}
        </div>

        <button
          onClick={() => setIsSaveModalOpen(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            backgroundColor: "#1C1D21",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            color: "#F4F4F5",
            padding: "6px 10px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: "600",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          Save Preset
        </button>
      </div>

      {/* ── Templates List ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {displayedTemplates.map((template) => {
          const isActive = activeTemplateId === template.id;

          return (
            <div
              key={template.id}
              style={{
                borderRadius: "8px",
                border: isActive ? "1px solid #F59E0B" : "1px solid rgba(255, 255, 255, 0.06)",
                backgroundColor: isActive ? "#18191E" : "#16171B",
                overflow: "hidden",
                transition: "all 0.15s ease-out",
                boxShadow: isActive ? "0 0 16px rgba(245, 158, 11, 0.15)" : "none",
              }}
            >
              <div
                onClick={() => onApplyTemplate(template)}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", cursor: "pointer" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontWeight: "700", color: "#F4F4F5", fontSize: "13px" }}>{template.name}</span>
                  {template.isNew && (
                    <span style={{ backgroundColor: "#EA580C", color: "#FFF", fontSize: "9px", fontWeight: "800", padding: "1px 6px", borderRadius: "10px", textTransform: "uppercase" }}>
                      New
                    </span>
                  )}
                </div>

                {isActive && (
                  <div style={{ width: "16px", height: "16px", borderRadius: "50%", backgroundColor: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", color: "#000", fontSize: "10px", fontWeight: "900" }}>
                    ✓
                  </div>
                )}
              </div>

              {isActive && (
                <div style={{ padding: "0 14px 14px 14px", display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid rgba(255, 255, 255, 0.04)", paddingTop: "10px" }}>
                  <div style={{ position: "relative", width: "100%", height: "96px", backgroundColor: "#0D0E11", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", padding: "8px", boxSizing: "border-box" }}>
                    <span style={{ fontSize: "10px", color: currentConfig.primaryColor, fontWeight: "600", transition: "color 0.15s ease-out" }}>
                      the quick
                    </span>
                    <span
                      style={{
                        fontFamily: currentConfig.fontFamily || "sans-serif",
                        fontSize: currentConfig.layout === "splash" ? "22px" : "18px",
                        fontWeight: currentConfig.fontWeight || "900",
                        color: currentConfig.emphasisColor,
                        textTransform: "uppercase",
                        textShadow: currentConfig.hasDropShadow
                          ? `0px 4px 10px ${currentConfig.dropShadowColor || "rgba(0,0,0,0.9)"}`
                          : "none",
                        WebkitTextStroke: currentConfig.hasTextStroke
                          ? `${currentConfig.strokeWidth ?? 1}px ${currentConfig.strokeColor || "#000000"}`
                          : "none",
                      }}
                    >
                      BROWN
                    </span>
                    <span style={{ fontSize: "10px", color: currentConfig.primaryColor, fontWeight: "600", transition: "color 0.15s ease-out" }}>
                      fox jumps
                    </span>
                  </div>

                  {/* Layout */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "0.5px", color: "#71717A", textTransform: "uppercase" }}>Layout</span>
                    <div style={{ display: "flex", background: "#0C0D0E", padding: "2px", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                      <button
                        onClick={() => onUpdateActiveConfig({ layoutMode: "splash" })}
                        style={{ flex: 1, padding: "5px 0", borderRadius: "4px", fontSize: "11px", fontWeight: "700", border: "none", background: currentConfig.layout === "splash" ? "#1C1D21" : "transparent", color: currentConfig.layout === "splash" ? "#F59E0B" : "#71717A", cursor: "pointer" }}
                      >
                        ⚡ Splash
                      </button>
                      <button
                        onClick={() => onUpdateActiveConfig({ layoutMode: "center" })}
                        style={{ flex: 1, padding: "5px 0", borderRadius: "4px", fontSize: "11px", fontWeight: "700", border: "none", background: currentConfig.layout === "center" ? "#1C1D21" : "transparent", color: currentConfig.layout === "center" ? "#F59E0B" : "#71717A", cursor: "pointer" }}
                      >
                        ≡ Center
                      </button>
                    </div>
                  </div>

                  {/* Colors */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "0.5px", color: "#71717A", textTransform: "uppercase" }}>Colors</span>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#0C0D0E", padding: "6px 10px", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                      <span style={{ fontSize: "11px", color: "#A1A1AA", fontWeight: "600" }}>Primary (Base)</span>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <input
                          type="color"
                          value={currentConfig.primaryColor || "#FFFFFF"}
                          onChange={(e) => onUpdateActiveConfig({ primaryColor: e.target.value, textColor: e.target.value })}
                          style={{ width: "24px", height: "24px", borderRadius: "4px", border: "none", cursor: "pointer" }}
                        />
                        <span style={{ fontFamily: "monospace", fontSize: "10px", color: "#FFF" }}>
                          {(currentConfig.primaryColor || "#FFFFFF").toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Emphasis */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", background: "#0C0D0E", padding: "8px", borderRadius: "6px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                    <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "0.5px", color: "#71717A", textTransform: "uppercase" }}>Emphasis</span>
                    <div style={{ display: "flex", background: "#141517", padding: "2px", borderRadius: "4px" }}>
                      <button onClick={() => onUpdateActiveConfig({ emphasisMode: "emphasize" })} style={{ flex: 1, padding: "4px 0", borderRadius: "3px", fontSize: "10px", fontWeight: "700", border: "none", background: currentConfig.emphasisMode === "emphasize" ? "#1C1D21" : "transparent", color: currentConfig.emphasisMode === "emphasize" ? "#F59E0B" : "#71717A", cursor: "pointer" }}>Emphasize</button>
                      <button onClick={() => onUpdateActiveConfig({ emphasisMode: "spotlight" })} style={{ flex: 1, padding: "4px 0", borderRadius: "3px", fontSize: "10px", fontWeight: "700", border: "none", background: currentConfig.emphasisMode === "spotlight" ? "rgba(245, 158, 11, 0.15)" : "transparent", color: currentConfig.emphasisMode === "spotlight" ? "#F59E0B" : "#71717A", cursor: "pointer" }}>Spotlight</button>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "4px" }}>
                      <span style={{ fontSize: "10px", color: "#A1A1AA" }}>Keyword Color</span>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <input
                          type="color"
                          value={currentConfig.emphasisColor || "#06B6D4"}
                          onChange={(e) => onUpdateActiveConfig({ emphasisColor: e.target.value })}
                          style={{ width: "22px", height: "22px", borderRadius: "4px", border: "none", cursor: "pointer" }}
                        />
                        <span style={{ fontFamily: "monospace", fontSize: "10px", color: "#FFF" }}>
                          {(currentConfig.emphasisColor || "#06B6D4").toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button onClick={onRemoveStyle} style={{ width: "100%", backgroundColor: "#10B981", color: "#000", fontWeight: "800", padding: "8px 0", borderRadius: "6px", fontSize: "11px", border: "none", cursor: "pointer" }}>
                    Remove Style
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isSaveModalOpen && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
          <div style={{ backgroundColor: "#141517", border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", width: "280px", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3 style={{ margin: 0, color: "#FFF", fontSize: "13px", fontWeight: "700" }}>Save Preset</h3>
            <form onSubmit={handleSavePresetSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input type="text" placeholder="Preset Name" value={presetNameInput} onChange={(e) => setPresetNameInput(e.target.value)} autoFocus style={{ width: "100%", backgroundColor: "#0C0D0E", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "6px", padding: "6px 8px", fontSize: "11px", color: "#FFF", outline: "none", boxSizing: "border-box" }} />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                <button type="button" onClick={() => setIsSaveModalOpen(false)} style={{ padding: "5px 10px", backgroundColor: "#1C1D21", color: "#A1A1AA", border: "none", borderRadius: "4px", fontSize: "11px", cursor: "pointer" }}>Cancel</button>
                <button type="submit" style={{ padding: "5px 12px", backgroundColor: "#F59E0B", color: "#000", border: "none", borderRadius: "4px", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};