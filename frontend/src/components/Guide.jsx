import { useEffect, useRef, useState } from "react";
import { fetchAnalysisConfig } from "../lib/api";
import { ExBtc, ExDerivatives, ExHtf, ExLiquidation, ExMomentum, ExStructure, ExTrend, ExVolume } from "./GuideFigures";
import { localeOf, useLang, useT } from "../lib/i18n";

// Full-screen beginner guide: what every criterion means, why it is there and exactly how it
// is computed. Numbers (thresholds, weights) come from /analysis/config, so the text always
// matches what the server uses. Vietnamese or English (VN/EN switch): each block is written in
// both languages, `en ? <>English</> : <>Tiếng Việt</>` or t("…", "…").

const CRITERIA = ["htf", "trend", "structure", "momentum", "volume", "derivatives", "btc", "liquidation"];
const HIGHER = [["5m", "30m"], ["15m", "1H"], ["30m", "2H"], ["1H", "4H"], ["4H", "1D"], ["12H", "3D"], ["1D", "1W"]];

const h2 = { fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em", margin: "0 0 10px" };
const h3 = { fontSize: 16, fontWeight: 700, margin: "0 0 6px" };
const p = { fontSize: 15, lineHeight: 1.65, color: "var(--text)", margin: "0 0 10px" };
const muted = { ...p, color: "var(--text-muted)", fontSize: 14 };
const ul = { ...p, paddingLeft: 20, display: "grid", gap: 4 };
const code = { fontFamily: "var(--font-mono)", fontSize: 13, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, padding: "1px 6px", whiteSpace: "nowrap" };
const box = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "18px 18px 8px" };
const tag = { display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)", margin: "6px 0 4px" };
const th = { textAlign: "left", padding: "6px 10px 6px 0", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 };
const td = { padding: "6px 10px 6px 0", borderTop: "1px solid var(--border)", fontSize: 14 };

const C = ({ children }) => <code style={code}>{children}</code>;
const Sig = ({ v, children }) => (
  <li><b style={{ fontFamily: "var(--font-mono)", color: v > 0 ? "var(--up)" : v < 0 ? "var(--down)" : "var(--text-muted)" }}>{v > 0 ? "+" : v < 0 ? "−" : ""}{Math.abs(v)}</b> {children}</li>
);

const formula = { fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: 1.7, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px", margin: "0 0 10px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" };

function Indicator({ name, what, f, read }) {
  const t = useT();
  return (
    <div style={{ ...box, minWidth: 0 }}>
      <h3 style={h3}>{name}</h3>
      <div style={tag}>{t("Mô tả", "What it is")}</div>
      <p style={p}>{what}</p>
      <div style={tag}>{t("Công thức", "Formula")}</div>
      <pre style={formula}>{f}</pre>
      <div style={tag}>{t("Cách đọc", "How to read it")}</div>
      <p style={p}>{read}</p>
    </div>
  );
}

function Criterion({ id, n, title, why, ex, children }) {
  const t = useT();
  return (
    <section id={`g-${id}`} style={{ ...box, minWidth: 0 }} aria-labelledby={`g-${id}-t`}>
      <h3 id={`g-${id}-t`} style={h3}>{n}. {title}</h3>
      <div style={tag}>{t("Mô tả", "Why it matters")}</div>
      <p style={p}>{why}</p>
      <div style={tag}>{t("Cách tính", "How it is computed")}</div>
      {children}
      {ex && (
        <div style={{ borderTop: "1px solid var(--border)", marginTop: 6, paddingTop: 6 }}>
          <div style={tag}>{t("Ví dụ minh hoạ", "Illustrated example")}</div>
          {ex}
        </div>
      )}
    </section>
  );
}

export default function Guide({ onClose }) {
  const lang = useLang(), t = useT(), en = lang === "en";
  const [cfg, setCfg] = useState(null);
  const closeRef = useRef(null);

  useEffect(() => {
    fetchAnalysisConfig(lang).then(setCfg).catch(() => setCfg(false));
  }, [lang]);

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";          // the page behind does not scroll
    closeRef.current?.focus();
    const onKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose]);

  const T = cfg?.thresholds || {
    ema_fast: 20, ema_slow: 50, rsi_mid: 50, rsi_overbought: 75, rsi_oversold: 25, vol_lookback: 20, vol_ratio: 1.2,
    oi_change_pct: 3, funding_ok_max: 0.03, funding_hot: 0.05, pivot_window: 3, adx_trend_min: 20, score_strong: 50,
    score_lean: 20, liq_range_pct: 5, liq_imbalance: 0.25,
  };
  const names = cfg?.criteria || {};
  const sets = cfg?.weight_sets;
  const ef = `EMA${T.ema_fast}`, es = `EMA${T.ema_slow}`;

  // zIndex above the chat button (1002): the guide covers the whole screen.
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="guide-title"
      style={{ position: "fixed", inset: 0, zIndex: 1100, background: "var(--bg)", overflowY: "auto", overscrollBehavior: "contain" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 1, background: "var(--bg-surface)", borderBottom: "1px solid var(--border)" }}>
        {/* Full width so the close button sits in the top-right corner of the screen. */}
        <div style={{ padding: "14px max(16px, min(24px, 4vw))", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <h1 id="guide-title" style={{ fontSize: 18, fontWeight: 800 }}>{t("Hướng dẫn đọc phân tích", "How to read the analysis")}</h1>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("Đóng hướng dẫn", "Close the guide")}
            style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 10, border: "1px solid var(--border-hover)", background: "transparent", color: "var(--text)", fontSize: 20, lineHeight: 1, cursor: "pointer" }}>
            ✕
          </button>
        </div>
      </div>

      <main style={{ maxWidth: 860, margin: "0 auto", padding: "24px max(16px, min(24px, 4vw)) 64px", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 28 }}>
        <nav aria-label={t("Mục lục", "Contents")} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[["g-indicators", "Các chỉ số", "Indicators"], ["g-criteria", "Các tiêu chí", "Criteria"], ["g-score", "Cách tính điểm", "Scoring"], ["g-warn", "Cảnh báo", "Warnings"], ["g-weights", "Trọng số", "Weights"], ["g-bottoms", "Dấu hiệu đáy", "Bottom signals"], ["g-limits", "Giới hạn", "Limits"]].map(([id, vi, enText]) => (
            <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
              style={{ fontSize: 13, color: "var(--text)", textDecoration: "none", border: "1px solid var(--border)", borderRadius: 999, padding: "6px 12px" }}>{t(vi, enText)}</a>
          ))}
        </nav>

        <section id="g-indicators" style={{ display: "grid", gap: 14, scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Các chỉ số", "Indicators")}</h2>
          <p style={muted}>
            {en ? <>
              The technical indicators the criteria below use. Each <b>candle</b> is one period of time (on the 4H timeframe each
              candle is 4 hours) with an Open, High, Low and Close price and a volume. Green candle: Close ≥ Open; red candle:
              Close &lt; Open. Unless stated otherwise, indicators are computed on the Close.
            </> : <>
              Các chỉ số kỹ thuật mà các tiêu chí bên dưới sử dụng. Mỗi <b>nến</b> là một khoảng thời gian (khung 4H thì mỗi nến
              là 4 giờ) với giá Mở, Cao, Thấp, Đóng và khối lượng. Nến xanh: Đóng ≥ Mở; nến đỏ: Đóng &lt; Mở. Nếu không ghi khác,
              chỉ số được tính trên giá Đóng.
            </>}
          </p>
          <Indicator name={t(`EMA (đường trung bình động hàm mũ): ${ef}, ${es}`, `EMA (exponential moving average): ${ef}, ${es}`)}
            what={t(`Giá trung bình của n nến gần nhất, trong đó nến càng gần càng được tính nặng hơn, nên EMA bám giá nhanh hơn trung bình thường. Trang dùng ${ef} (nhanh) và ${es} (chậm).`,
              `The average price of the last n candles, where newer candles weigh more, so an EMA follows price faster than a plain average. The page uses ${ef} (fast) and ${es} (slow).`)}
            f={t("k = 2 ÷ (n + 1)\nEMA = Đóng × k + EMA nến trước × (1 − k)\nGiá trị đầu tiên = trung bình cộng giá Đóng của n nến đầu",
              "k = 2 ÷ (n + 1)\nEMA = Close × k + previous EMA × (1 − k)\nFirst value = average Close of the first n candles")}
            read={t(`Giá trên EMA: giá đang ở phía trên đường trung bình. ${ef} nằm trên ${es}: giá trung bình của các nến gần đây cao hơn của một đoạn dài hơn, tức xu hướng tăng; ngược lại là xu hướng giảm. ${es} cần đủ ${T.ema_slow} nến mới tính được.`,
              `Price above the EMA: price is above its average. ${ef} above ${es}: the average of recent candles is higher than that of a longer stretch, i.e. an uptrend; the reverse is a downtrend. ${es} needs ${T.ema_slow} candles before it can be computed.`)} />
          <Indicator name={t("MA (trung bình đơn giản)", "MA (simple moving average)")}
            what={t("Trung bình cộng thông thường, mọi nến tính như nhau.", "A plain average: every candle counts the same.")}
            f={t("MA(n) = (giá trị nến 1 + … + giá trị nến n) ÷ n", "MA(n) = (value of candle 1 + … + value of candle n) ÷ n")}
            read={t("Dùng trong phần Dấu hiệu đáy: MA200 tuần (giá trung bình khoảng 4 năm) và trung bình volume 20 nến để nhận ra nến bán tháo.",
              "Used in Bottom signals: the weekly MA200 (average price over about 4 years) and the 20-candle average volume to spot capitulation candles.")} />
          <Indicator name={t("RSI(14) (chỉ số sức mạnh tương đối)", "RSI(14) (relative strength index)")}
            what={t("So độ lớn các nhịp tăng với các nhịp giảm trong khoảng 14 nến gần đây, thang 0–100.", "Compares the size of the up moves with the down moves over the last 14 candles, on a 0–100 scale.")}
            f={t("d = Đóng − Đóng nến trước\nTăng = d nếu d > 0, ngược lại 0  ·  Giảm = −d nếu d < 0, ngược lại 0\nTB tăng, TB giảm: lần đầu = trung bình 14 nến;\n  sau đó = (TB cũ × 13 + giá trị mới) ÷ 14\nRSI = 100 − 100 ÷ (1 + TB tăng ÷ TB giảm)",
              "d = Close − previous Close\nGain = d if d > 0, else 0  ·  Loss = −d if d < 0, else 0\nAvg gain, avg loss: first = average of 14 candles;\n  then = (old avg × 13 + new value) ÷ 14\nRSI = 100 − 100 ÷ (1 + avg gain ÷ avg loss)")}
            read={t(`Trên ${T.rsi_mid}: bên mua mạnh hơn; dưới ${T.rsi_mid}: bên bán mạnh hơn. RSI ≥ ${T.rsi_overbought} là quá mua, ≤ ${T.rsi_oversold} là quá bán (phần Dấu hiệu đáy dùng mốc 30).`,
              `Above ${T.rsi_mid}: buyers are stronger; below ${T.rsi_mid}: sellers are stronger. RSI ≥ ${T.rsi_overbought} is overbought, ≤ ${T.rsi_oversold} is oversold (Bottom signals use 30).`)} />
          <Indicator name="MACD(12, 26, 9)"
            what={t("Đo đà của giá bằng khoảng cách giữa một EMA ngắn và một EMA dài.", "Measures price momentum as the gap between a short EMA and a long EMA.")}
            f={t("Đường MACD = EMA12 − EMA26\nĐường tín hiệu = EMA9 của đường MACD\nHistogram = Đường MACD − Đường tín hiệu",
              "MACD line = EMA12 − EMA26\nSignal line = EMA9 of the MACD line\nHistogram = MACD line − signal line")}
            read={t("Đường MACD trên 0: EMA ngắn nằm trên EMA dài, đà tăng. Histogram dương và lớn dần: đà tăng đang mạnh lên. Histogram âm nhưng co dần về 0: đà giảm đang yếu đi.",
              "MACD line above 0: the short EMA is above the long one, upward momentum. Positive and growing histogram: the upward momentum is strengthening. Negative histogram shrinking towards 0: the downward momentum is fading.")} />
          <Indicator name={t("ADX(14) (chỉ số định hướng trung bình)", "ADX(14) (average directional index)")}
            what={t("Đo độ mạnh của xu hướng, không quan tâm lên hay xuống, thang 0–100.", "Measures how strong the trend is, up or down alike, on a 0–100 scale.")}
            f={t("Lên = Cao − Cao nến trước  ·  Xuống = Thấp nến trước − Thấp\n+DM = Lên nếu Lên > Xuống và Lên > 0, ngược lại 0\n−DM = Xuống nếu Xuống > Lên và Xuống > 0, ngược lại 0\nTR = lớn nhất của (Cao − Thấp, |Cao − Đóng nến trước|, |Thấp − Đóng nến trước|)\nCộng dồn 14 kỳ: Tổng mới = Tổng cũ − Tổng cũ ÷ 14 + giá trị mới\n+DI = 100 × +DM14 ÷ TR14  ·  −DI = 100 × −DM14 ÷ TR14\nDX = 100 × |+DI − −DI| ÷ (+DI + −DI)\nADX = (ADX cũ × 13 + DX) ÷ 14, giá trị đầu = trung bình 14 DX đầu",
              "Up = High − previous High  ·  Down = previous Low − Low\n+DM = Up if Up > Down and Up > 0, else 0\n−DM = Down if Down > Up and Down > 0, else 0\nTR = largest of (High − Low, |High − previous Close|, |Low − previous Close|)\n14-period smoothing: new sum = old sum − old sum ÷ 14 + new value\n+DI = 100 × +DM14 ÷ TR14  ·  −DI = 100 × −DM14 ÷ TR14\nDX = 100 × |+DI − −DI| ÷ (+DI + −DI)\nADX = (old ADX × 13 + DX) ÷ 14, first value = average of the first 14 DX")}
            read={t(`ADX dưới ${T.adx_trend_min}: giá đi ngang, kết luận luôn là "Đi ngang". Từ ${T.adx_trend_min} đến 40: có xu hướng. Trên 40: xu hướng rất mạnh.`,
              `ADX under ${T.adx_trend_min}: price is ranging and the verdict is always "Ranging". From ${T.adx_trend_min} to 40: trending. Above 40: a very strong trend.`)} />
          <Indicator name={t("Volume (khối lượng)", "Volume")}
            what={t("Số coin được mua bán trong một nến.", "How many coins were traded in one candle.")}
            f={t(`Tỉ lệ volume = Tổng volume nến xanh ÷ Tổng volume nến đỏ\n(trong ${T.vol_lookback} nến gần nhất)`,
              `Volume ratio = total green-candle volume ÷ total red-candle volume\n(over the last ${T.vol_lookback} candles)`)}
            read={t(`Tỉ lệ ≥ ${T.vol_ratio}×: bên mua áp đảo; ≤ 1 ÷ ${T.vol_ratio}: bên bán áp đảo. Giá tăng mà volume nhỏ thì dễ là nhịp tăng yếu.`,
              `Ratio ≥ ${T.vol_ratio}×: buyers dominate; ≤ 1 ÷ ${T.vol_ratio}: sellers dominate. A rise on small volume is often a weak one.`)} />
          <Indicator name={t("Đỉnh, đáy (pivot)", "Highs and lows (pivots)")}
            what={t("Các điểm giá quay đầu, dùng để đọc cấu trúc giá.", "The points where price turned, used to read the price structure.")}
            f={t(`Đỉnh = nến có giá Cao lớn nhất trong ${T.pivot_window} nến trước và ${T.pivot_window} nến sau nó\nĐáy = nến có giá Thấp nhỏ nhất trong ${T.pivot_window} nến trước và ${T.pivot_window} nến sau nó`,
              `High = a candle whose High is the largest of the ${T.pivot_window} candles before and the ${T.pivot_window} after it\nLow = a candle whose Low is the smallest of the ${T.pivot_window} candles before and the ${T.pivot_window} after it`)}
            read={t(`Cần thêm ${T.pivot_window} nến sau mới xác nhận được, nên đỉnh/đáy mới nhất luôn trễ ${T.pivot_window} nến. Đỉnh sau cao hơn đỉnh trước (HH) và đáy sau cao hơn đáy trước (HL) là cấu trúc tăng.`,
              `It takes ${T.pivot_window} more candles to confirm one, so the newest high/low always lags by ${T.pivot_window} candles. A higher high (HH) and a higher low (HL) make an uptrend structure.`)} />
          <Indicator name={t("Open Interest (OI, hợp đồng mở)", "Open Interest (OI)")}
            what={t("Tổng giá trị (USD) các hợp đồng futures đang mở trên Binance. Mỗi hợp đồng có một bên long và một bên short.",
              "The total value (USD) of the futures contracts open on Binance. Every contract has a long side and a short side.")}
            f={t(`% thay đổi OI = (OI hiện tại ÷ OI ${T.vol_lookback} kỳ trước − 1) × 100`, `OI change % = (current OI ÷ OI ${T.vol_lookback} periods ago − 1) × 100`)}
            read={t("OI tăng: tiền mới đang vào vị thế. OI tăng cùng lúc giá tăng: dòng tiền mới ủng hộ đà tăng. OI giảm: các vị thế đang đóng lại (chốt lời hoặc bị thanh lý).",
              "Rising OI: new money is opening positions. OI rising while price rises: new money backs the rise. Falling OI: positions are closing (profit-taking or liquidations).")} />
          <Indicator name={t("Funding rate (phí funding)", "Funding rate")}
            what={t("Phí trả định kỳ mỗi 8 giờ giữa phe long và phe short của hợp đồng vĩnh cửu, để giá futures bám sát giá spot.",
              "A fee paid every 8 hours between longs and shorts of perpetual contracts, so the futures price tracks the spot price.")}
            f={t("Funding > 0: long trả cho short  ·  Funding < 0: short trả cho long\nPhí mỗi lần = giá trị vị thế × funding",
              "Funding > 0: longs pay shorts  ·  Funding < 0: shorts pay longs\nFee each time = position value × funding")}
            read={t(`Dương nhẹ (≤ ${T.funding_ok_max}%) là bình thường khi thị trường tăng. Từ ${T.funding_hot}% trở lên: phe long quá đông, dễ bị xả. Âm từ −${T.funding_ok_max}% trở xuống: phe short đông, có thể bị ép (short squeeze).`,
              `Slightly positive (≤ ${T.funding_ok_max}%) is normal in a rising market. ${T.funding_hot}% or more: longs are too crowded and prone to a flush. −${T.funding_ok_max}% or lower: shorts are crowded and may be squeezed (short squeeze).`)} />
        </section>


        <section id="g-criteria" style={{ display: "grid", gap: 14, scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Các tiêu chí", "Criteria")}</h2>
          <p style={muted}>
            {t(`Mỗi tiêu chí cho một tín hiệu từ −1 (giảm) đến +1 (tăng); cách gộp chúng thành điểm nằm ở mục "Cách tính điểm" bên dưới. Mỗi tiêu chí có một ví dụ minh hoạ. Giá trong ví dụ là giá giả lập để thấy rõ từng trường hợp (chu kỳ EMA cũng được rút ngắn cho vừa khung hình), nhưng mọi chỉ báo và tín hiệu trong ví dụ đều được tính bằng đúng quy tắc trang đang dùng.`,
              `Each criterion gives a signal from −1 (down) to +1 (up); how they are combined into a score is in "Scoring" below. Each criterion has an illustrated example. The prices in the examples are made up to show each case clearly (the EMA periods are also shortened to fit the frame), but every indicator and signal in them is computed with the exact rules the page uses.`)}
          </p>

          <Criterion id="htf" ex={<ExHtf T={T} />} n={1} title={names.htf || t("Đồng thuận khung lớn", "Higher-timeframe agreement")}
            why={t("Xu hướng trên khung dài thường bền hơn khung ngắn. Một tín hiệu tăng ở khung 1H mà khung 4H đang giảm mạnh thì dễ chỉ là một nhịp hồi. Tiêu chí này hỏi: bức tranh lớn có ủng hộ không?",
              "A trend on a longer timeframe usually lasts longer than on a short one. A bullish signal on 1H while 4H is falling hard is often just a bounce. This criterion asks: does the bigger picture agree?")}>
            <p style={p}>{en ? <>The same computation as criterion 2 (EMA trend), but on the <b>higher timeframe</b>:</> : <>Áp dụng đúng cách tính của tiêu chí 2 (Xu hướng EMA), nhưng trên <b>khung lớn hơn</b>:</>}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "0 0 10px" }}>
              {HIGHER.map(([a, b]) => <C key={a}>{a} → {b}</C>)}
            </div>
            <p style={muted}>{t("Nến khung lớn đang chạy dở cũng được tính, với giá hiện tại làm giá đóng.", "The higher-timeframe candle still in progress counts too, with the current price as its close.")}</p>
          </Criterion>

          <Criterion id="trend" ex={<ExTrend T={T} />} n={2} title={names.trend || t("Xu hướng EMA", "EMA trend")}
            why={t(`Hai đường trung bình ${ef} (nhanh) và ${es} (chậm) là cách phổ biến nhất để xác định xu hướng. Khi giá nằm trên cả hai và đường nhanh nằm trên đường chậm, thị trường đang ở xu hướng tăng; ngược lại là xu hướng giảm.`,
              `The two averages ${ef} (fast) and ${es} (slow) are the most common way to tell the trend. When price is above both and the fast line is above the slow one, the market is in an uptrend; the reverse is a downtrend.`)}>
            <ul style={ul}>
              <Sig v={1}>{t(`Giá > ${ef} > ${es}: xu hướng tăng rõ.`, `Price > ${ef} > ${es}: a clear uptrend.`)}</Sig>
              <Sig v={0.5}>{t(`Giá trên ${es} và ${ef} trên ${es}, nhưng giá đang dưới ${ef}: điều chỉnh trong xu hướng tăng.`, `Price above ${es} and ${ef} above ${es}, but price under ${ef}: a pullback in an uptrend.`)}</Sig>
              <Sig v={0}>{t("Các trường hợp còn lại (các đường đan xen).", "Every other case (the lines are tangled).")}</Sig>
              <Sig v={-0.5}>{t(`Giá dưới ${es} và ${ef} dưới ${es}, nhưng giá đang trên ${ef}: hồi trong xu hướng giảm.`, `Price under ${es} and ${ef} under ${es}, but price above ${ef}: a bounce in a downtrend.`)}</Sig>
              <Sig v={-1}>{t(`Giá < ${ef} < ${es}: xu hướng giảm rõ.`, `Price < ${ef} < ${es}: a clear downtrend.`)}</Sig>
            </ul>
            <p style={muted}>
              {t(`Coin mới niêm yết chưa đủ ${T.ema_slow} nến cho ${es}: dùng ${ef} và hướng của nó (so với 5 nến trước). Giá trên ${ef} và ${ef} đang đi lên thì +0.5, giá dưới ${ef} và ${ef} đang đi xuống thì −0.5, còn lại 0.`,
                `A newly listed coin without ${T.ema_slow} candles for ${es}: ${ef} and its direction (vs 5 candles ago) are used. Price above ${ef} with ${ef} rising gives +0.5, price under ${ef} with ${ef} falling gives −0.5, otherwise 0.`)}
            </p>
          </Criterion>

          <Criterion id="structure" ex={<ExStructure T={T} />} n={3} title={names.structure || t("Cấu trúc giá", "Price structure")}
            why={t("Xu hướng tăng thật sự tạo ra các đỉnh sau cao hơn đỉnh trước (Higher High) và đáy sau cao hơn đáy trước (Higher Low). Đây là cách nhìn xu hướng trực tiếp từ giá, không qua đường trung bình nào.",
              "A real uptrend makes each high higher than the last (Higher High) and each low higher than the last (Higher Low). This reads the trend straight from price, without any average.")}>
            <p style={p}>
              {en ? <>
                Find the <b>confirmed highs/lows</b> (pivots): a candle is a high if its High is the highest of {T.pivot_window} candles
                on each side; lows likewise. Take the 2 latest highs and 2 latest lows and check, in this order:
              </> : <>
                Tìm các <b>đỉnh/đáy xác nhận</b> (pivot): một nến là đỉnh nếu giá cao của nó cao nhất trong {T.pivot_window} nến
                mỗi bên; đáy tương tự. Lấy 2 đỉnh và 2 đáy gần nhất, xét theo thứ tự:
              </>}
            </p>
            <ul style={ul}>
              <Sig v={1}>{t("Giá đã vượt đỉnh gần nhất (phá kháng cự).", "Price is above the latest high (broke resistance).")}</Sig>
              <Sig v={-1}>{t("Giá đã thủng đáy gần nhất (thủng hỗ trợ).", "Price is below the latest low (broke support).")}</Sig>
              <Sig v={1}>{t("Đỉnh sau cao hơn đỉnh trước và đáy sau cao hơn đáy trước (HH/HL).", "A higher high and a higher low (HH/HL).")}</Sig>
              <Sig v={-1}>{t("Đỉnh sau thấp hơn và đáy sau thấp hơn (LH/LL).", "A lower high and a lower low (LH/LL).")}</Sig>
              <Sig v={0}>{t("Lẫn lộn (ví dụ đỉnh cao hơn nhưng đáy thấp hơn).", "Mixed (e.g. a higher high but a lower low).")}</Sig>
            </ul>
          </Criterion>

          <Criterion id="momentum" ex={<ExMomentum T={T} />} n={4} title={names.momentum || t("Động lượng (RSI + MACD)", "Momentum (RSI + MACD)")}
            why={t("Xu hướng là hướng đi, động lượng là tốc độ và độ mạnh của bước đi. Giá vẫn tăng nhưng động lượng yếu dần thường là dấu hiệu sớm của việc chững lại. Tiêu chí này dùng hai chỉ báo quen thuộc: RSI và MACD.",
              "Trend is the direction; momentum is the speed and strength of the move. Price still rising while momentum fades is often an early sign of a stall. This criterion uses two well-known indicators: RSI and MACD.")}>
            <p style={p}>{en ? <><b>RSI(14) part</b>: RSI compares recent up candles with down candles, on a 0–100 scale.</> : <><b>Phần RSI(14)</b>: RSI đo tỉ lệ nến tăng so với nến giảm gần đây, thang 0–100.</>}</p>
            <ul style={ul}>
              <Sig v={1}>{t(`RSI ≥ ${T.rsi_mid} và cao hơn 3 nến trước (đang mạnh lên).`, `RSI ≥ ${T.rsi_mid} and higher than 3 candles ago (strengthening).`)}</Sig>
              <Sig v={0.5}>{t(`Như trên nhưng RSI ≥ ${T.rsi_overbought} (quá mua, dễ điều chỉnh, nên chỉ cho một nửa).`, `As above but RSI ≥ ${T.rsi_overbought} (overbought, prone to a pullback, so only half).`)}</Sig>
              <Sig v={-1}>{t(`RSI < ${T.rsi_mid} và thấp hơn 3 nến trước.`, `RSI < ${T.rsi_mid} and lower than 3 candles ago.`)}</Sig>
              <Sig v={-0.5}>{t(`Như trên nhưng RSI ≤ ${T.rsi_oversold} (quá bán, dễ hồi).`, `As above but RSI ≤ ${T.rsi_oversold} (oversold, prone to a bounce).`)}</Sig>
              <Sig v={0}>{t("Các trường hợp còn lại.", "Every other case.")}</Sig>
            </ul>
            <p style={p}>{en ? <><b>MACD(12, 26, 9) part</b>: uses the histogram, the gap between the MACD line and the signal line.</> : <><b>Phần MACD(12, 26, 9)</b>: dùng histogram, tức khoảng cách giữa đường MACD và đường tín hiệu.</>}</p>
            <ul style={ul}>
              <Sig v={1}>{t("Histogram dương và đang mở rộng (lớn hơn nến trước).", "Histogram positive and widening (larger than the previous candle).")}</Sig>
              <Sig v={0.5}>{t("Histogram dương nhưng thu hẹp.", "Histogram positive but narrowing.")}</Sig>
              <Sig v={-1}>{t("Histogram âm và đang mở rộng về phía âm.", "Histogram negative and widening further below zero.")}</Sig>
              <Sig v={-0.5}>{t("Histogram âm nhưng thu hẹp.", "Histogram negative but narrowing.")}</Sig>
            </ul>
            <p style={p}>{en ? <>The criterion's signal = the <b>average</b> of the RSI part and the MACD part.</> : <>Tín hiệu của tiêu chí = <b>trung bình cộng</b> của phần RSI và phần MACD.</>}</p>
          </Criterion>

          <Criterion id="volume" ex={<ExVolume T={T} />} n={5} title={names.volume || t("Volume xác nhận", "Volume confirmation")}
            why={t("Giá tăng mà khối lượng giao dịch thấp thì dễ là tăng 'ảo'. Khi các nến tăng có khối lượng áp đảo các nến giảm, nghĩa là bên mua thực sự đang bỏ tiền vào.",
              "A rise on low trading volume is often a 'hollow' one. When up candles carry far more volume than down candles, buyers are really putting money in.")}>
            <p style={p}>
              {en ? <>
                Over the last {T.vol_lookback} candles, add up the volume of the <b>green candles</b> (close ≥ open) and of the <b>red candles</b>:
              </> : <>
                Trong {T.vol_lookback} nến gần nhất, cộng khối lượng của các <b>nến xanh</b> (đóng ≥ mở) và các <b>nến đỏ</b>:
              </>}
            </p>
            <ul style={ul}>
              <Sig v={1}>{t(`Volume nến xanh ≥ ${T.vol_ratio}× volume nến đỏ.`, `Green-candle volume ≥ ${T.vol_ratio}× red-candle volume.`)}</Sig>
              <Sig v={-1}>{t(`Volume nến đỏ ≥ ${T.vol_ratio}× volume nến xanh.`, `Red-candle volume ≥ ${T.vol_ratio}× green-candle volume.`)}</Sig>
              <Sig v={0}>{t("Không bên nào áp đảo.", "Neither side dominates.")}</Sig>
            </ul>
          </Criterion>

          <Criterion id="derivatives" ex={<ExDerivatives T={T} />} n={6} title={names.derivatives || t("Phái sinh (OI + Funding)", "Derivatives (OI + Funding)")}
            why={t("Phần lớn khối lượng crypto nằm ở hợp đồng futures. Open Interest (OI) là tổng số hợp đồng đang mở: OI tăng nghĩa là có tiền mới vào lệnh. Funding là phí bên long và bên short trả cho nhau mỗi 8 giờ: funding cao nghĩa là phe long đang quá đông, dễ bị 'xả'.",
              "Most crypto volume is in futures. Open Interest (OI) is the total of open contracts: rising OI means new money is opening positions. Funding is the fee longs and shorts pay each other every 8 hours: high funding means longs are too crowded and prone to a 'flush'.")}>
            <p style={p}>{t(`Dùng % thay đổi OI trong ${T.vol_lookback} kỳ, % thay đổi giá trong ${T.vol_lookback} nến, và funding gần nhất. Xét theo thứ tự:`,
              `Uses the OI change % over ${T.vol_lookback} periods, the price change % over ${T.vol_lookback} candles, and the latest funding. Checked in this order:`)}</p>
            <ul style={ul}>
              <Sig v={-1}>{t(`Funding ≥ ${T.funding_hot}%: long quá đông.`, `Funding ≥ ${T.funding_hot}%: longs too crowded.`)}</Sig>
              <Sig v={-1}>{t(`OI tăng ≥ ${T.oi_change_pct}% trong khi giá giảm: phe short đang mở thêm lệnh.`, `OI up ≥ ${T.oi_change_pct}% while price falls: shorts are adding positions.`)}</Sig>
              <Sig v={1}>{t(`OI tăng ≥ ${T.oi_change_pct}% cùng lúc giá tăng, và funding ≤ ${T.funding_ok_max}%: tiền mới vào lệnh tăng mà chưa quá nóng.`, `OI up ≥ ${T.oi_change_pct}% while price rises, and funding ≤ ${T.funding_ok_max}%: new money backs the rise without overheating.`)}</Sig>
              <Sig v={0}>{t("Các trường hợp còn lại.", "Every other case.")}</Sig>
            </ul>
            <p style={muted}>{t(`Coin không có futures trên Binance: "Thiếu dữ liệu", không tính vào điểm.`, `A coin without futures on Binance: "No data", left out of the score.`)}</p>
          </Criterion>

          <Criterion id="btc" ex={<ExBtc T={T} />} n={7} title={names.btc || t("Bối cảnh BTC", "BTC context")}
            why={t("Phần lớn altcoin chạy theo Bitcoin: khi BTC giảm mạnh, rất ít coin đi ngược được. Backtest của trang cho thấy đây là tiêu chí có sức dự báo tốt nhất ở khung 4H trở lên.",
              "Most altcoins follow Bitcoin: when BTC falls hard, very few coins can go the other way. The page's backtest found this is the most predictive criterion on 4H and above.")}>
            <p style={p}>{en ? <>The computation of criterion 2 (EMA trend) applied to <b>BTC/USDT on the same timeframe</b>.</> : <>Áp dụng cách tính của tiêu chí 2 (Xu hướng EMA) cho <b>BTC/USDT cùng khung thời gian</b>.</>}</p>
            <p style={muted}>{t("Khi đang phân tích chính BTC: tiêu chí này không có, trọng số của nó được chia lại theo tỉ lệ cho 7 tiêu chí còn lại.", "When analysing BTC itself: this criterion is left out and its weight is shared pro rata among the other 7.")}</p>
          </Criterion>

          <Criterion id="liquidation" ex={<ExLiquidation T={T} />} n={8} title={names.liquidation || t("Vùng thanh lý (ước tính)", "Liquidation zones (estimated)")}
            why={t("Khi giá chạm mức thanh lý của một nhóm lệnh đòn bẩy, sàn buộc đóng các lệnh đó, tạo ra lệnh mua/bán dồn dập. Vì vậy giá hay bị 'hút' về những vùng tập trung nhiều lệnh chờ thanh lý, như một nam châm.",
              "When price reaches the liquidation level of a group of leveraged positions, the exchange force-closes them, creating a burst of buying/selling. So price is often 'pulled' towards areas packed with positions waiting to be liquidated, like a magnet.")}>
            <p style={p}>
              {en ? <>Binance does not publish where positions sit, so this is an <b>estimated model</b> (like other public heatmaps):</>
                : <>Binance không công bố vị trí các lệnh, nên đây là <b>mô hình ước tính</b> (như các heatmap công khai khác):</>}
            </p>
            {en ? (
              <ul style={ul}>
                <li>Each rise in OI during a candle is treated as new positions opened at that candle's average price. Every new contract has two sides: one long and one short.</li>
                <li>New positions are split across assumed leverages of 10x / 25x / 50x / 100x (5% / 20% / 40% / 35%). A long at leverage L is liquidated near <C>entry × (1 − 1/L + 0.4%)</C>, a short near <C>entry × (1 + 1/L − 0.4%)</C>.</li>
                <li>A level price has already traded through counts as liquidated and is removed. When OI falls, every remaining level shrinks in proportion.</li>
                <li>
                  The <b>pull</b> of each side = money waiting to be liquidated ÷ distance to price (%), within ±{T.liq_range_pct}%.
                  Shorts waiting above pull price <i>up</i> (when liquidated they must buy), longs waiting below pull it <i>down</i>.
                </li>
              </ul>
            ) : (
              <ul style={ul}>
                <li>Mỗi lần OI tăng trong một nến được coi là có lệnh mới mở ở giá trung bình của nến đó. Mỗi hợp đồng mới luôn có hai bên: một người long và một người short.</li>
                <li>Lệnh mới được chia theo đòn bẩy giả định 10x / 25x / 50x / 100x (5% / 20% / 40% / 35%). Lệnh long đòn bẩy L bị thanh lý gần <C>giá vào × (1 − 1/L + 0.4%)</C>, lệnh short gần <C>giá vào × (1 + 1/L − 0.4%)</C>.</li>
                <li>Mức nào đã bị giá chạm qua thì coi như đã thanh lý và bị xoá. OI giảm thì mọi mức còn lại giảm theo tỉ lệ.</li>
                <li>
                  <b>Lực hút</b> mỗi phía = tổng tiền chờ thanh lý ÷ khoảng cách tới giá (%), trong phạm vi ±{T.liq_range_pct}%.
                  Short chờ phía trên hút giá <i>lên</i> (khi bị thanh lý họ phải mua), long chờ phía dưới hút giá <i>xuống</i>.
                </li>
              </ul>
            )}
            <p style={p}>{t("Gọi chênh lệch = (lực hút lên − lực hút xuống) ÷ tổng:", "Let imbalance = (upward pull − downward pull) ÷ total:")}</p>
            <ul style={ul}>
              <Sig v={1}>{t(`Chênh lệch ≥ ${Math.round(2 * T.liq_imbalance * 100) / 100} về phía lên.`, `Imbalance ≥ ${Math.round(2 * T.liq_imbalance * 100) / 100} upwards.`)}</Sig>
              <Sig v={0.5}>{t(`Chênh lệch ≥ ${T.liq_imbalance} về phía lên.`, `Imbalance ≥ ${T.liq_imbalance} upwards.`)}</Sig>
              <Sig v={0}>{t(`Chênh lệch nhỏ hơn ${T.liq_imbalance}.`, `Imbalance smaller than ${T.liq_imbalance}.`)}</Sig>
              <Sig v={-0.5}>{t(`Chênh lệch ≥ ${T.liq_imbalance} về phía xuống.`, `Imbalance ≥ ${T.liq_imbalance} downwards.`)}</Sig>
              <Sig v={-1}>{t(`Chênh lệch ≥ ${Math.round(2 * T.liq_imbalance * 100) / 100} về phía xuống.`, `Imbalance ≥ ${Math.round(2 * T.liq_imbalance * 100) / 100} downwards.`)}</Sig>
            </ul>
            <p style={muted}>{en ? <>Note: price often sweeps through a liquidation cluster and then <b>reverses</b>, so this is where price may go, not where it will stop.</>
              : <>Lưu ý: giá thường quét qua cụm thanh lý rồi <b>đảo chiều</b>, nên đây là nơi giá có thể tới, không phải nơi giá sẽ dừng lại.</>}</p>
          </Criterion>
        </section>

        <section id="g-score" style={{ scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Cách tính điểm", "Scoring")}</h2>
          <p style={p}>
            {en ? <>
              Each criterion gives a <b>signal</b>: <C>+1</C> is clearly up, <C>+0.5</C> partly up, <C>0</C> neutral,
              <C>−0.5</C> and <C>−1</C> the same on the down side. A criterion without data (e.g. a coin with no futures
              contract) shows "No data" and is <b>left out</b>, instead of counting as 0.
            </> : <>
              Mỗi tiêu chí cho một <b>tín hiệu</b>: <C>+1</C> là tăng rõ, <C>+0.5</C> là tăng một phần, <C>0</C> là trung tính,
              <C>−0.5</C> và <C>−1</C> tương tự cho phía giảm. Tiêu chí nào không có dữ liệu (ví dụ coin không có hợp đồng
              futures) sẽ ghi "Thiếu dữ liệu" và <b>không được tính</b>, thay vì bị coi là 0.
            </>}
          </p>
          <p style={p}>{en ? <>Each criterion has a <b>weight</b> (importance). The final score is the weighted average:</> : <>Mỗi tiêu chí có một <b>trọng số</b> (độ quan trọng). Điểm cuối cùng là trung bình có trọng số:</>}</p>
          <p style={{ ...p, fontFamily: "var(--font-mono)", fontSize: 14, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px" }}>
            {t("Điểm = 100 × Σ(trọng số × tín hiệu) ÷ Σ(trọng số của các tiêu chí có dữ liệu)", "Score = 100 × Σ(weight × signal) ÷ Σ(weights of the criteria with data)")}
          </p>
          <p style={p}>
            {en ? <>Example: only 2 criteria, weight 20 with signal +1 and weight 10 with signal −0.5. Score = 100 × (20 − 5) ÷ 30 = <b>+50</b>.</>
              : <>Ví dụ: chỉ có 2 tiêu chí, trọng số 20 với tín hiệu +1 và trọng số 10 với tín hiệu −0.5. Điểm = 100 × (20 − 5) ÷ 30 = <b>+50</b>.</>}
          </p>
          <p style={p}>{t("Từ điểm ra kết luận:", "From score to verdict:")}</p>
          <ul style={ul}>
            <li><b>≥ +{T.score_strong}</b>: {t("Xu hướng tăng mạnh", "Strong uptrend")} · <b>≥ +{T.score_lean}</b>: {t("Nghiêng tăng", "Leaning up")}</li>
            <li><b>≤ −{T.score_strong}</b>: {t("Xu hướng giảm mạnh", "Strong downtrend")} · <b>≤ −{T.score_lean}</b>: {t("Nghiêng giảm", "Leaning down")}</li>
            <li>{t("Ở giữa: Trung tính", "In between: Neutral")}</li>
            <li>
              {en ? <>
                <b>The "Ranging" exception:</b> if <b>ADX(14)</b> is under <b>{T.adx_trend_min}</b>, the verdict is always "Ranging,
                no trend yet", whatever the score. ADX measures the <i>strength</i> of a trend (up or down alike); a low ADX
                means price is drifting sideways, and trend signals are very often wrong then.
              </> : <>
                <b>Ngoại lệ "Đi ngang":</b> nếu chỉ báo <b>ADX(14)</b> dưới <b>{T.adx_trend_min}</b>, kết luận luôn là "Đi ngang,
                chưa có xu hướng", bất kể điểm. ADX đo <i>độ mạnh</i> của xu hướng (không quan tâm lên hay xuống); ADX thấp
                nghĩa là giá đang lình xình, và các tín hiệu xu hướng lúc đó rất dễ sai.
              </>}
            </li>
          </ul>
        </section>

        <section id="g-warn" style={{ scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Các cảnh báo (không cộng trừ điểm)", "Warnings (they do not change the score)")}</h2>
          {en ? (
            <ul style={ul}>
              <li><b>RSI overbought / oversold</b> (≥ {T.rsi_overbought} or ≤ {T.rsi_oversold}): a pullback or technical bounce is likely even if the trend holds.</li>
              <li><b>Negative funding</b> (≤ −{T.funding_ok_max}%): shorts are crowded, a short squeeze can happen (price jumps and forces shorts to close).</li>
              <li><b>Higher timeframe against the current one</b>: the signal is less reliable.</li>
              <li><b>Largest liquidation cluster less than 1% away</b>: price may sweep there quickly and reverse, be careful with stops near it.</li>
              <li><b>5m, 15m, 30m timeframes</b>: the backtest found no criterion predicts price a few candles ahead on these. Read the score as a description of the current trend.</li>
            </ul>
          ) : (
            <ul style={ul}>
              <li><b>RSI quá mua / quá bán</b> (≥ {T.rsi_overbought} hoặc ≤ {T.rsi_oversold}): dễ điều chỉnh hoặc hồi kỹ thuật dù xu hướng vẫn còn.</li>
              <li><b>Funding âm</b> (≤ −{T.funding_ok_max}%): phe short đông, có thể xảy ra short squeeze (giá tăng vọt ép short đóng lệnh).</li>
              <li><b>Khung lớn ngược chiều khung hiện tại</b>: tín hiệu kém tin cậy hơn.</li>
              <li><b>Cụm thanh lý lớn nhất cách giá dưới 1%</b>: giá có thể quét nhanh tới đó rồi đảo chiều, cẩn thận đặt stop gần đó.</li>
              <li><b>Khung 5m, 15m, 30m</b>: backtest cho thấy ở các khung này không tiêu chí nào dự báo được giá vài nến tới. Hãy xem điểm như mô tả xu hướng hiện tại.</li>
            </ul>
          )}
        </section>

        <section id="g-weights" style={{ scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Trọng số đến từ đâu?", "Where do the weights come from?")}</h2>
          {en ? (<>
            <p style={p}>
              The weights are <b>not set by gut feeling</b>. The page replays (backtests) these same criteria on the history of 13 large
              coins (BTC, ETH, BNB, XRP, SOL, TRX, DOGE, ADA, LTC, AVAX, SUI, TAO, DOT), checks which criteria really ran ahead of
              price over the next 5 candles, and gives those criteria more weight. There are <b>two weight sets</b>: one for 5m–1H
              and one for 4H–1D, because the two groups of timeframes behave very differently.
            </p>
            <p style={p}>
              Every Sunday morning the system backtests again. The weights only change when the new set beats the old one on data it
              has never seen, and each criterion moves by at most 3 points per run, so the weights do not chase noise.
            </p>
            <p style={p}>
              Derivatives and Liquidation need Open Interest history. Binance keeps only about 30 days, so the backtest of these two
              criteria uses the OI, funding and futures candle history of <b>Bybit</b> (available since 2020). When you view an
              analysis, the data still comes from Binance.
            </p>
          </>) : (<>
            <p style={p}>
              Trọng số <b>không đặt theo cảm tính</b>. Trang chạy lại (backtest) chính các tiêu chí này trên lịch sử của 13 coin
              lớn (BTC, ETH, BNB, XRP, SOL, TRX, DOGE, ADA, LTC, AVAX, SUI, TAO, DOT), xem tiêu chí nào thật sự đi trước giá 5 nến sau đó, rồi
              cho tiêu chí đó trọng số cao hơn. Có <b>hai bộ trọng số</b>: một cho khung 5m–1H, một cho khung 4H–1D, vì hai nhóm
              khung hoạt động rất khác nhau.
            </p>
            <p style={p}>
              Mỗi sáng Chủ nhật hệ thống tự backtest lại. Trọng số chỉ thay đổi khi bộ mới tốt hơn bộ cũ trên phần dữ liệu nó
              chưa từng thấy, và mỗi lần mỗi tiêu chí chỉ đổi tối đa 3 điểm, để tránh chạy theo nhiễu.
            </p>
            <p style={p}>
              Riêng Phái sinh và Thanh lý cần lịch sử Open Interest. Binance chỉ giữ khoảng 30 ngày, nên phần backtest của hai tiêu
              chí này dùng lịch sử OI, funding và nến futures của sàn <b>Bybit</b> (có từ 2020). Khi bạn xem phân tích, dữ liệu
              vẫn lấy từ Binance.
            </p>
          </>)}
          {sets && (
            <div style={{ overflowX: "auto", margin: "4px 0 12px" }}>
              <table style={{ borderCollapse: "collapse", width: "100%", maxWidth: 520 }}>
                <caption style={{ ...muted, textAlign: "left", margin: "0 0 6px" }}>{t("Trọng số đang dùng", "Weights in use")}</caption>
                <thead><tr><th style={th}>{t("Tiêu chí", "Criterion")}</th><th style={{ ...th, textAlign: "right" }}>5m–1H</th><th style={{ ...th, textAlign: "right" }}>4H–1D</th></tr></thead>
                <tbody>
                  {CRITERIA.map(k => (
                    <tr key={k}>
                      <td style={td}>{names[k] || k}</td>
                      <td style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)" }}>{sets.short?.[k]}</td>
                      <td style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)" }}>{sets.long?.[k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {cfg === false && <p style={muted}>{t("Không tải được trọng số hiện tại; bạn xem trong bảng tiêu chí ngay dưới kết luận.", "Could not load the current weights; see them in the criteria table under the verdict.")}</p>}
          <p style={p}>
            {en ? <>
              You can edit every threshold and weight in <b>"Thresholds and weights (editable)"</b> at the bottom of the analysis
              page. Your values are saved in your browser; press "Restore defaults" to go back to the automatic set.
            </> : <>
              Bạn có thể tự chỉnh mọi ngưỡng và trọng số trong mục <b>"Ngưỡng và trọng số (chỉnh được)"</b> ở cuối trang phân
              tích. Giá trị bạn chỉnh được lưu trong trình duyệt của bạn; bấm "Khôi phục mặc định" để quay về bộ tự động.
            </>}
          </p>
        </section>

        <section id="g-bottoms" style={{ scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Dấu hiệu đáy", "Bottom signals")}</h2>
          <p style={p}>
            {en ? <>
              The <b>"Bottom signals"</b> card (under the liquidation map) answers: is price at a low, and will that low hold? It
              does not depend on the timeframe you picked and always looks at 3 horizons: <b>short term</b> (4H candles), <b>mid
              term</b> (1D candles) and <b>cycle</b> (weekly candles).
            </> : <>
              Ô <b>"Dấu hiệu đáy"</b> (dưới bản đồ thanh lý) trả lời câu hỏi: giá đang ở đáy, đáy này có giữ được không? Ô này
              không phụ thuộc khung bạn đang chọn mà luôn xét 3 tầm: <b>ngắn hạn</b> (nến 4H), <b>trung hạn</b> (nến 1D) và
              <b> chu kỳ</b> (nến tuần).
            </>}
          </p>
          <h3 style={h3}>{t("4 dấu hiệu đáy (đọc ở nến đã đóng gần nhất)", "4 bottom signs (read on the last closed candle)")}</h3>
          {en ? (
            <ul style={ul}>
              <li><b>RSI oversold</b>: RSI(14) ≤ 30 in the last 3 candles. Price has been sold too far.</li>
              <li><b>Bullish RSI divergence</b>: price makes a lower low but RSI makes a higher low (the earlier RSI low under 40, the two lows at most 40 candles apart, the new one confirmed within the last 15 candles). Price still falls but selling is fading.</li>
              <li><b>MACD negative but recovering</b>: the MACD line is under 0 and the histogram has risen for 2 candles in a row. The decline is slowing.</li>
              <li><b>Capitulation candle</b>: in the last 5 candles there is a red candle with volume ≥ 2× the average of the 20 candles before it. Sellers panic, which often happens near the end of a decline.</li>
            </ul>
          ) : (
            <ul style={ul}>
              <li><b>RSI quá bán</b>: RSI(14) ≤ 30 trong 3 nến gần nhất. Giá đã bị bán quá đà.</li>
              <li><b>Phân kỳ tăng RSI</b>: giá tạo đáy thấp hơn đáy trước, nhưng RSI tạo đáy cao hơn (đáy RSI trước dưới 40, hai đáy cách nhau tối đa 40 nến, đáy mới xác nhận trong 15 nến gần nhất). Giá còn giảm nhưng lực bán yếu dần.</li>
              <li><b>MACD âm nhưng đang hồi</b>: đường MACD dưới 0 và histogram tăng 2 nến liên tiếp. Đà giảm đang chậm lại.</li>
              <li><b>Nến bán tháo</b>: trong 5 nến gần nhất có một nến đỏ với volume ≥ 2 lần trung bình 20 nến trước đó. Người bán hoảng loạn, thường xảy ra gần cuối một nhịp giảm.</li>
            </ul>
          )}
          <h3 style={h3}>{t("Tỉ lệ % được tính thế nào?", "How is the % computed?")}</h3>
          {en ? (<>
            <p style={p}>
              <b>"At a 7-day low"</b> means the lowest price of the last day (6 4H candles) is also the lowest of 7 days. That low
              <b> "held"</b> if price did not go lower in the next 7 days. The mid term works the same on 1D candles: the low of the
              last 7 days is the lowest of 60 days, and is not broken in the next 60 days.
            </p>
            <p style={p}>
              The page counted every such case in the history of 13 large coins since 2017, grouped by how many bottom signs there
              were at the time. The number you see is the result of the group with as many signs as now. The table is re-measured
              every Sunday morning together with the weights, and only replaced when there are enough samples and the order makes
              sense (0 signs lowest, 3–4 signs highest):
            </p>
          </>) : (<>
            <p style={p}>
              <b>"Ở đáy 7 ngày"</b> nghĩa là mức thấp nhất trong 1 ngày qua (6 nến 4H) cũng là mức thấp nhất của 7 ngày. Đáy đó
              <b> "giữ được"</b> nếu trong 7 ngày sau giá không xuống thấp hơn. Trung hạn tính tương tự trên nến 1D: đáy của 7 ngày
              gần nhất là thấp nhất 60 ngày, và không bị thủng trong 60 ngày sau.
            </p>
            <p style={p}>
              Trang đã đếm lại mọi lần như vậy trên lịch sử 13 coin lớn từ 2017, chia theo số dấu hiệu đáy có lúc đó. Con số bạn
              thấy là kết quả của nhóm có cùng số dấu hiệu với hiện tại. Bảng được đo lại mỗi sáng Chủ nhật cùng lúc với trọng số,
              và chỉ thay khi đủ mẫu và thứ tự hợp lý (0 dấu hiệu thấp nhất, 3–4 dấu hiệu cao nhất):
            </p>
          </>)}
          {cfg?.bottoms && (
            <div style={{ margin: "4px 0 12px" }}>
              <table style={{ borderCollapse: "collapse", width: "100%", maxWidth: 520 }}>
                <caption style={{ ...muted, textAlign: "left", margin: "0 0 6px" }}>
                  {t("Tỉ lệ đáy giữ được theo số dấu hiệu", "Share of lows that held, by number of signs")}
                  {cfg.bottoms.updated_at ? t(" · đo ngày ", " · measured ") + new Date(String(cfg.bottoms.updated_at).endsWith("Z") ? cfg.bottoms.updated_at : cfg.bottoms.updated_at + "Z").toLocaleDateString(localeOf(lang)) : ""}
                </caption>
                <thead><tr><th style={th}>{t("Số dấu hiệu", "Signs")}</th><th style={{ ...th, textAlign: "right" }}>{t("Ngắn hạn (4H, 7 ngày)", "Short term (4H, 7 days)")}</th><th style={{ ...th, textAlign: "right" }}>{t("Trung hạn (1D, 60 ngày)", "Mid term (1D, 60 days)")}</th></tr></thead>
                <tbody>
                  {[0, 1, 2, 3].map(k => (
                    <tr key={k}>
                      <td style={td}>{k === 3 ? "3–4" : k}</td>
                      {["short", "mid"].map(h => (
                        <td key={h} style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)" }}>
                          {Math.round(cfg.bottoms.rates[h][k] * 100)}% <span style={{ color: "var(--text-muted)", fontSize: 12 }}>({cfg.bottoms.samples[h][k]} {t("lần", "lows")})</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td style={{ ...td, color: "var(--text-muted)" }}>{t("Mọi lần ở đáy", "All lows")}</td>
                    {["short", "mid"].map(h => <td key={h} style={{ ...td, textAlign: "right", fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>{Math.round(cfg.bottoms.base[h] * 100)}%</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p style={p}>
            {t(`Cách đọc: nhìn chung càng nhiều dấu hiệu thì đáy càng hay giữ được. Ở cả nửa dữ liệu cũ lẫn nửa dữ liệu mới, nhóm 0 dấu hiệu luôn thấp nhất và nhóm 3–4 dấu hiệu luôn cao nhất. Nhưng ngay cả khi có 3–4 dấu hiệu, khoảng một nửa (trung hạn) đến gần hai phần ba (ngắn hạn) số đáy vẫn bị thủng. Khi giá không ở đáy, ô hiển thị "—" cùng khoảng cách tới đáy gần nhất: tỉ lệ chỉ áp dụng khi giá đang ở đáy.`,
              `How to read it: overall, the more signs, the more often the low holds. In both the older and the newer half of the data, the 0-sign group is always lowest and the 3–4-sign group always highest. But even with 3–4 signs, about half (mid term) to nearly two thirds (short term) of the lows still broke. When price is not at a low, the card shows "—" with the distance to the nearest low: the rate only applies while price is at a low.`)}
          </p>
          <h3 style={h3}>{t("Đáy chu kỳ (nến tuần)", "Cycle bottom (weekly candles)")}</h3>
          <p style={p}>
            {en ? <>
              A cycle bottom is the big low after a whole bear market (for BTC: Dec 2018 and Nov 2022). Binance history has only 2
              of them, far too few for a rate, so the page only <b>counts 5 conditions</b> often seen at those bottoms:
            </> : <>
              Đáy chu kỳ là đáy lớn sau cả một mùa giảm giá (với BTC: 12/2018 và 11/2022). Lịch sử Binance mới có 2 lần như vậy, quá
              ít để tính tỉ lệ, nên trang chỉ <b>đếm 5 điều kiện</b> thường thấy ở các đáy đó:
            </>}
          </p>
          {en ? (
            <ul style={ul}>
              <li>Price 70% or more below its highest high (on Binance).</li>
              <li>Weekly RSI ≤ 30 in the last 8 weeks.</li>
              <li>Price under the weekly MA200 (average close of 200 weeks; needs 200 weeks of data).</li>
              <li>A capitulation week: a red week with volume ≥ 2× the 20-week average, in the last 8 weeks.</li>
              <li>Weekly MACD under 0 but the histogram rising.</li>
            </ul>
          ) : (
            <ul style={ul}>
              <li>Giá thấp hơn đỉnh cao nhất (trên Binance) từ 70% trở lên.</li>
              <li>RSI tuần ≤ 30 trong 8 tuần gần nhất.</li>
              <li>Giá dưới MA200 tuần (trung bình giá đóng 200 tuần; cần đủ 200 tuần dữ liệu).</li>
              <li>Có tuần bán tháo: tuần đỏ với volume ≥ 2 lần trung bình 20 tuần, trong 8 tuần gần nhất.</li>
              <li>MACD tuần dưới 0 nhưng histogram đang tăng.</li>
            </ul>
          )}
          <p style={muted}>
            {en ? <>
              Checked on history: BTC met 4/5 conditions in the weeks around the Dec 2018 bottom and in many weeks from Jun to Dec
              2022 (the real bottom was Nov 2022). The checklist points at a <b>bottom zone</b>, not the exact bottom week. For
              altcoins, "down ≥ 70%" often stays true for years because few altcoins return to their old high, so the checklist
              tends to signal early.
            </> : <>
              Kiểm tra lại trên lịch sử: BTC đạt 4/5 điều kiện trong các tuần quanh đáy 12/2018 và nhiều tuần từ 6 đến 12/2022 (đáy
              thật là 11/2022). Checklist chỉ ra <b>vùng đáy</b>, không chỉ đúng tuần đáy. Với altcoin, điều kiện "giảm ≥ 70%" hay
              đúng trong nhiều năm vì ít altcoin quay lại đỉnh cũ, nên checklist dễ báo sớm.
            </>}
          </p>
        </section>

        <section id="g-limits" style={{ scrollMarginTop: 80 }}>
          <h2 style={h2}>{t("Giới hạn cần biết", "Limits to know")}</h2>
          {en ? (
            <ul style={ul}>
              <li>Even on 4H–1D, the score's edge is <b>small</b>: right a bit more often than wrong, not a sure-win tool.</li>
              <li>On 5m–30m, the score has almost no predictive power.</li>
              <li>The liquidation zones are a model estimate, not real orders.</li>
              <li>The bottom rates are past statistics on 13 large coins; small or newly listed coins may behave differently.</li>
              <li>News and macro events (interest rates, CPI...) can turn the market without any technical indicator warning first.</li>
              <li>Always set your own stop-loss and only use money you can afford to lose. This is not investment advice.</li>
            </ul>
          ) : (
            <ul style={ul}>
              <li>Ngay cả ở khung 4H–1D, lợi thế của điểm số là <b>nhỏ</b>: đúng chiều nhiều hơn sai một chút, không phải công cụ chắc thắng.</li>
              <li>Ở khung 5m–30m, điểm số gần như không có sức dự báo.</li>
              <li>Vùng thanh lý là ước tính từ mô hình, không phải lệnh thật.</li>
              <li>Tỉ lệ đáy là thống kê quá khứ trên 13 coin lớn; coin nhỏ hoặc mới niêm yết có thể hành xử khác.</li>
              <li>Tin tức, sự kiện vĩ mô (lãi suất, CPI...) có thể đảo chiều thị trường mà không chỉ báo kỹ thuật nào báo trước.</li>
              <li>Luôn tự đặt điểm cắt lỗ và chỉ dùng số tiền bạn chấp nhận mất. Đây không phải lời khuyên đầu tư.</li>
            </ul>
          )}
          <p style={muted}>{t(`Có thắc mắc về một kết quả cụ thể? Bấm biểu tượng trợ lý AI ở góc dưới bên phải và hỏi, ví dụ "Vì sao điểm đang âm?".`,
            `Questions about a specific result? Press the AI assistant icon in the bottom-right corner and ask, e.g. "Why is the score negative?".`)}</p>
        </section>
      </main>
    </div>
  );
}
