import React, { useRef, useState } from "react";
import { StyleConfig } from "../../types";
import { GOOGLE_FONTS, FONT_WEIGHTS, defaultStyleConfig } from "../../presets";

interface TextAndEffectsPanelProps {
  config?: StyleConfig;
  styleConfig?: StyleConfig;
  onChange: (updated: Partial<StyleConfig>) => void;
  onUploadCustomFont?: (file: File) => void;
  onUploadFont?: (file: File) => void;
}

export const TextAndEffectsPanel: React.FC<TextAndEffectsPanelProps> = ({
  config,
  styleConfig,
  onChange,
  onUploadCustomFont,
  onUploadFont,
}) => {
  const cfg = { ...defaultStyleConfig, ...(config || styleConfig || {}) };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleFontUpload = onUploadCustomFont || onUploadFont;

  const [openSections, setOpenSections] = useState({
    font: true,
    format: true,
    position: true,
    color: true,
    emphasis: true,
    spacing: true,
    effects: true,
  });

  const toggleSection = (sec: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  return (
    <div style={{ width: "100%", backgroundColor: "#141517", color: "#E4E4E7", fontSize: "12px", fontFamily: "Inter, sans-serif", userSelect: "none", overflowY: "auto", padding: "12px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "16px" }}>
      
      {/* ── 1. BASE TYPOGRAPHY ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderBottom: "1px solid #22242A", paddingBottom: "12px" }}>
        <button onClick={() => toggleSection("font")} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px", color: "#A1A1AA", textTransform: "uppercase", background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
          <span>Base Font Family</span>
          <span>{openSections.font ? "▾" : "▸"}</span>
        </button>

        {openSections.font && (
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <select value={cfg.fontFamily || "Roboto"} onChange={(e) => onChange({ fontFamily: e.target.value })} style={{ width: "100%", backgroundColor: "#1C1D22", border: "1px solid #2E3038", borderRadius: "4px", padding: "6px 10px", fontSize: "12px", color: "#FFF", outline: "none" }}>
              <optgroup label="Sans-Serif">
                {GOOGLE_FONTS.filter((f) => !["Playfair Display", "Cinzel", "Merriweather", "Caveat", "Dancing Script", "Courier New"].includes(f)).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </optgroup>
              <optgroup label="Serif (Editorial & Cinema)">
                <option value="Playfair Display">Playfair Display</option>
                <option value="Cinzel">Cinzel</option>
                <option value="Merriweather">Merriweather</option>
              </optgroup>
              <optgroup label="Display & Handwritten">
                <option value="Caveat">Caveat</option>
                <option value="Dancing Script">Dancing Script</option>
                <option value="Courier New">Courier Prime</option>
              </optgroup>
            </select>

            <input type="file" ref={fileInputRef} accept=".ttf,.otf,.woff,.woff2" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && handleFontUpload?.(e.target.files[0])} />
            <button onClick={() => fileInputRef.current?.click()} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", backgroundColor: "#18191E", border: "1px dashed #3F3F46", borderRadius: "4px", padding: "6px", fontSize: "11px", color: "#A1A1AA", cursor: "pointer" }}>
              Upload .ttf / .woff (Max 5MB)
            </button>

            <div>
              <label style={{ fontSize: "10px", color: "#71717A", display: "block", marginBottom: "4px" }}>Font Weight</label>
              <select value={cfg.fontWeight || "900"} onChange={(e) => onChange({ fontWeight: e.target.value })} style={{ width: "100%", backgroundColor: "#1C1D22", border: "1px solid #2E3038", borderRadius: "4px", padding: "6px 10px", fontSize: "12px", color: "#FFF", outline: "none" }}>
                {FONT_WEIGHTS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
              </select>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                <span style={{ color: "#A1A1AA" }}>Size</span>
                <span style={{ color: "#F59E0B", fontFamily: "monospace" }}>{cfg.fontSize || 44}px</span>
              </div>
              <input type="range" min={16} max={96} value={cfg.fontSize || 44} onChange={(e) => onChange({ fontSize: Number(e.target.value) })} style={{ width: "100%", accentColor: "#F59E0B" }} />
            </div>
          </div>
        )}
      </div>

      {/* ── 2. EMPHASIS & KEYWORD FONT ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderBottom: "1px solid #22242A", paddingBottom: "12px" }}>
        <button onClick={() => toggleSection("emphasis")} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px", color: "#A1A1AA", textTransform: "uppercase", background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
          <span>Emphasized Keyword Font</span>
          <span>{openSections.emphasis ? "▾" : "▸"}</span>
        </button>

        {openSections.emphasis && (
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <select value={cfg.emphasisFont || cfg.emphasisFontFamily || cfg.fontFamily} onChange={(e) => onChange({ emphasisFont: e.target.value, emphasisFontFamily: e.target.value })} style={{ width: "100%", backgroundColor: "#1C1D22", border: "1px solid #2E3038", borderRadius: "4px", padding: "6px 10px", fontSize: "12px", color: "#FFF", outline: "none" }}>
              <option value="">Same as Base Font</option>
              <option value="Playfair Display">Playfair Display (Italic Serif)</option>
              <option value="Caveat">Caveat (Scribble)</option>
              <option value="Dancing Script">Dancing Script (Cursive)</option>
              <option value="Impact">Impact (Punch Block)</option>
            </select>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                <span style={{ color: "#A1A1AA" }}>Keyword Scale</span>
                <span style={{ color: "#F59E0B", fontFamily: "monospace" }}>{cfg.emphasisScale || 2.0}x</span>
              </div>
              <input type="range" min={1.0} max={2.5} step={0.05} value={cfg.emphasisScale || 2.0} onChange={(e) => onChange({ emphasisScale: Number(e.target.value) })} style={{ width: "100%", accentColor: "#F59E0B" }} />
            </div>
          </div>
        )}
      </div>

      {/* ── 3. COLORS & TONES ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderBottom: "1px solid #22242A", paddingBottom: "12px" }}>
        <button onClick={() => toggleSection("color")} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px", color: "#A1A1AA", textTransform: "uppercase", background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
          <span>Colors & Tones</span>
          <span>{openSections.color ? "▾" : "▸"}</span>
        </button>

        {openSections.color && (
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#1C1D22", padding: "8px", borderRadius: "6px", border: "1px solid #2E3038" }}>
              <span style={{ color: "#FFF", fontWeight: "600" }}>Primary (Base Text)</span>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input type="color" value={cfg.primaryColor || "#FFFFFF"} onChange={(e) => onChange({ primaryColor: e.target.value, textColor: e.target.value })} style={{ width: "24px", height: "24px", borderRadius: "4px", border: "none", cursor: "pointer" }} />
                <span style={{ fontFamily: "monospace", fontSize: "10px", color: "#FFF" }}>{String(cfg.primaryColor || "#FFFFFF").toUpperCase()}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#1C1D22", padding: "8px", borderRadius: "6px", border: "1px solid #2E3038" }}>
              <span style={{ color: "#FFF", fontWeight: "600" }}>Emphasis Color</span>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input type="color" value={cfg.emphasisColor || "#06B6D4"} onChange={(e) => onChange({ emphasisColor: e.target.value })} style={{ width: "24px", height: "24px", borderRadius: "4px", border: "none", cursor: "pointer" }} />
                <span style={{ fontFamily: "monospace", fontSize: "10px", color: "#FFF" }}>{String(cfg.emphasisColor || "#06B6D4").toUpperCase()}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 4. STROKE & BACKGROUND BOX ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <button onClick={() => toggleSection("effects")} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", fontSize: "11px", fontWeight: "700", letterSpacing: "0.5px", color: "#A1A1AA", textTransform: "uppercase", background: "transparent", border: "none", cursor: "pointer", padding: 0 }}>
          <span>Stroke & Box Model</span>
          <span>{openSections.effects ? "▾" : "▸"}</span>
        </button>

        {openSections.effects && (
          <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ backgroundColor: "#18191E", padding: "10px", borderRadius: "6px", border: "1px solid #272830", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontWeight: "600", color: "#FFF" }}>Text Stroke</span>
                <input type="checkbox" checked={cfg.hasTextStroke || false} onChange={(e) => onChange({ hasTextStroke: e.target.checked })} style={{ accentColor: "#F59E0B", cursor: "pointer" }} />
              </div>

              {cfg.hasTextStroke && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "6px", borderTop: "1px solid #22242A" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "10px", color: "#A1A1AA" }}>Stroke Color</span>
                    <input type="color" value={cfg.strokeColor || "#000000"} onChange={(e) => onChange({ strokeColor: e.target.value })} style={{ width: "20px", height: "20px", borderRadius: "4px", border: "none", cursor: "pointer" }} />
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px" }}>
                      <span style={{ color: "#A1A1AA" }}>Stroke Width</span>
                      <span style={{ fontFamily: "monospace", color: "#F59E0B" }}>{cfg.strokeWidth || 1}px</span>
                    </div>
                    <input type="range" min={1} max={12} value={cfg.strokeWidth || 1} onChange={(e) => onChange({ strokeWidth: Number(e.target.value) })} style={{ width: "100%", accentColor: "#F59E0B" }} />
                  </div>
                </div>
              )}
            </div>

            <div style={{ backgroundColor: "#18191E", padding: "10px", borderRadius: "6px", border: "1px solid #272830", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontWeight: "600", color: "#FFF" }}>Background Box</span>
                <input type="checkbox" checked={cfg.hasBackground || false} onChange={(e) => onChange({ hasBackground: e.target.checked })} style={{ accentColor: "#F59E0B", cursor: "pointer" }} />
              </div>

              {cfg.hasBackground && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "6px", borderTop: "1px solid #22242A" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "10px", color: "#A1A1AA" }}>Box Color</span>
                    <input type="color" value={cfg.backgroundColor || "#000000"} onChange={(e) => onChange({ backgroundColor: e.target.value })} style={{ width: "20px", height: "20px", borderRadius: "4px", border: "none", cursor: "pointer" }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                    <div>
                      <span style={{ fontSize: "9px", color: "#71717A" }}>Pad X</span>
                      <input type="number" value={cfg.backgroundWidthPad ?? 20} onChange={(e) => onChange({ backgroundWidthPad: Number(e.target.value) })} style={{ width: "100%", backgroundColor: "#121316", border: "1px solid #2E3038", borderRadius: "4px", padding: "4px", fontSize: "11px", color: "#FFF", fontFamily: "monospace" }} />
                    </div>
                    <div>
                      <span style={{ fontSize: "9px", color: "#71717A" }}>Pad Y</span>
                      <input type="number" value={cfg.backgroundHeightPad ?? 10} onChange={(e) => onChange({ backgroundHeightPad: Number(e.target.value) })} style={{ width: "100%", backgroundColor: "#121316", border: "1px solid #2E3038", borderRadius: "4px", padding: "4px", fontSize: "11px", color: "#FFF", fontFamily: "monospace" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};