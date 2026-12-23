import { useCallback, useEffect, useState } from "react";
import MarketChart from "./components/MarketChart";
import Analysis from "./components/Analysis";
import ChatPopup from "./components/ChatPopup";
import Guide from "./components/Guide";
import { LangContext, saveLang, savedLang } from "./lib/i18n";

const headerBtn = { fontSize: 12, color: "var(--text-muted)", textDecoration: "none", border: "1px solid var(--border)", borderRadius: 9, padding: "8px 14px", whiteSpace: "nowrap", background: "transparent", cursor: "pointer", fontFamily: "var(--font-display)", lineHeight: "normal" };

export default function App() {
  const [request, setRequest] = useState(null);   // coin picked on the chart → analysed below
  const [analysis, setAnalysis] = useState(null); // the analysis on screen → chatbot context
  const [guide, setGuide] = useState(false);
  const closeGuide = useCallback(() => setGuide(false), []);
  const [lang, setLang] = useState(savedLang);      // VN by default; the choice is remembered
  const toggleLang = () => setLang(l => { const n = l === "vi" ? "en" : "vi"; saveLang(n); return n; });
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const en = lang === "en";

  return (
    <LangContext.Provider value={lang}>
    <div style={{ minHeight: "100vh" }}>
      <header style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-surface)", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
            Crypto<span style={{ color: "var(--accent)" }}>Analysis</span>
          </h1>
          <div style={{ display: "flex", gap: 8 }}>
            {/* Shows both codes, the active one highlighted; a click switches to the other. */}
            <button type="button" onClick={toggleLang} aria-label={en ? "Chuyển sang tiếng Việt" : "Switch to English"}
              title={en ? "Tiếng Việt" : "English"}
              style={{ ...headerBtn, fontFamily: "var(--font-mono)", fontWeight: 600, padding: "8px 12px" }}>
              <span style={{ color: en ? "var(--text-muted)" : "var(--accent)" }}>VN</span>
              <span style={{ opacity: 0.5, margin: "0 5px" }}>/</span>
              <span style={{ color: en ? "var(--accent)" : "var(--text-muted)" }}>EN</span>
            </button>
            <button type="button" onClick={() => setGuide(true)} aria-haspopup="dialog"
              style={{ ...headerBtn, color: "var(--text)", borderColor: "var(--border-hover)" }}>
              {en ? "Guide" : "Hướng dẫn"}
            </button>
            <a href="/projects/crypto-analysis/admin" style={headerBtn}>Admin</a>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px max(16px, min(24px, 4vw)) 90px" }}>
        <MarketChart onSelect={label => setRequest({ symbol: label, n: Date.now() })} />
        <Analysis request={request} onAnalyzed={setAnalysis} />
      </main>

      <ChatPopup analysis={analysis} />
      {guide && <Guide onClose={closeGuide} />}
    </div>
    </LangContext.Provider>
  );
}
