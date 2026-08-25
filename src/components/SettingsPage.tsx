import React, { useState, useEffect } from "react";
import {
  getLearnedTypoCount,
  clearLearnedTypoMemory,
  getCustomWordBank,
  saveCustomWordBank,
  getSiteSettings,
  saveSiteSettings,
} from "../services/dictionaryStore";

interface SettingsPageProps {
  onBackToHome: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onBackToHome }) => {
  const [autoCorrectEnabled, setAutoCorrectEnabled] = useState(true);
  const [learnedCount, setLearnedCount] = useState(0);
  const [wordBankText, setWordBankText] = useState("");
  const [isSavedToast, setIsSavedToast] = useState(false);

  useEffect(() => {
    const settings = getSiteSettings();
    setAutoCorrectEnabled(settings.autoCorrectEnabled);
    setLearnedCount(getLearnedTypoCount());
    setWordBankText(getCustomWordBank().join(", "));
  }, []);

  const handleToggleAutoCorrect = (val: boolean) => {
    setAutoCorrectEnabled(val);
    saveSiteSettings({ autoCorrectEnabled: val });
  };

  const handleSaveWordBank = () => {
    const parsed = wordBankText.split(",").map((s) => s.trim()).filter(Boolean);
    saveCustomWordBank(parsed);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 2000);
  };

  const handleClearMemory = () => {
    if (confirm("Clear all learned typo corrections?")) {
      clearLearnedTypoMemory();
      setLearnedCount(0);
    }
  };

  return (
    <div style={{ width: "100%", height: "100%", backgroundColor: "#0C0D0E", color: "#F4F4F5", padding: "40px 60px", overflowY: "auto", fontFamily: "Inter, sans-serif", userSelect: "none", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "760px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", paddingBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button onClick={onBackToHome} style={{ padding: "6px 12px", borderRadius: "6px", backgroundColor: "#141517", border: "1px solid rgba(255,255,255,0.08)", color: "#A1A1AA", cursor: "pointer", fontSize: "12px", fontWeight: "700" }}>
              ← Home
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: "20px", fontWeight: "800" }}>Settings & Workspace Preferences</h1>
              <span style={{ fontSize: "12px", color: "#71717A" }}>Configure private AI memory, word banks, and security</span>
            </div>
          </div>
        </div>

        {/* ── 1. TYPO AUTO-CORRECTION MEMORY ── */}
        <div style={{ backgroundColor: "#141517", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h3 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "800" }}>Typo Auto-Correction Memory</h3>
              <p style={{ margin: 0, fontSize: "12px", color: "#71717A" }}>
                When enabled, any manual typo fix in the transcript is learned privately and applied to future projects.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoCorrectEnabled}
              onChange={(e) => handleToggleAutoCorrect(e.target.checked)}
              style={{ width: "18px", height: "18px", accentColor: "#F59E0B", cursor: "pointer" }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#1C1D21", padding: "12px 16px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
            <span style={{ fontSize: "12px", color: "#A1A1AA" }}>
              Privacy Status: <span style={{ color: "#FFF", fontFamily: "monospace", fontWeight: "800" }}>{learnedCount}</span> words memorized privately.
            </span>
            <button
              onClick={handleClearMemory}
              style={{ background: "transparent", border: "none", color: "#EF4444", fontWeight: "700", fontSize: "12px", cursor: "pointer" }}
            >
              🗑 Clear Learned Memory
            </button>
          </div>
        </div>

        {/* ── 2. CUSTOM AUTO-EMPHASIS WORD BANK ── */}
        <div style={{ backgroundColor: "#141517", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <h3 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "800" }}>Custom Keyword Word Bank</h3>
            <p style={{ margin: 0, fontSize: "12px", color: "#71717A" }}>
              Always prioritize emphasizing these custom brand names, products, or keywords (comma-separated).
            </p>
          </div>

          <textarea
            rows={3}
            value={wordBankText}
            onChange={(e) => setWordBankText(e.target.value)}
            placeholder="e.g. Utility Warehouse, Solana, SaaS, NextJS, FrameGo"
            style={{ width: "100%", backgroundColor: "#1C1D21", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px", padding: "12px", fontSize: "12px", color: "#FFF", outline: "none", fontFamily: "monospace", boxSizing: "border-box" }}
          />

          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "10px" }}>
            {isSavedToast && <span style={{ color: "#10B981", fontSize: "12px", fontWeight: "700" }}>✓ Word Bank Saved!</span>}
            <button
              onClick={handleSaveWordBank}
              style={{ backgroundColor: "#F59E0B", color: "#000", fontWeight: "800", fontSize: "12px", padding: "8px 18px", borderRadius: "6px", border: "none", cursor: "pointer" }}
            >
              Save Word Bank
            </button>
          </div>
        </div>

        {/* ── 3. SECURITY & PRIVACY STATUS ── */}
        <div style={{ backgroundColor: "#141517", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
          <h3 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "800" }}>Client-Side Isolation & Security</h3>
          <p style={{ margin: 0, fontSize: "12px", color: "#71717A" }}>
            All projects, media files, custom fonts, and learned typo dictionaries are encrypted and stored directly in your browser's IndexedDB.
          </p>
        </div>

      </div>
    </div>
  );
};