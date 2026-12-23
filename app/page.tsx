"use client";

import React, { useState, useEffect } from "react";
import {
  TRIGRAMS, TERMS, calcMeihua, drawTarotCards, DrawnTarot, calcLiuyao,
  calcBazi, getZodiacInfo, getZiweiPalaces, getQimenGrid, getDailySign, localAiReply
} from "./divination-data";

type TabKey = "home" | "meihua" | "tarot" | "liuyao" | "bazi" | "ziwei" | "qimen" | "xingzuo" | "daily";

type HistoryItem = {
  id: string; time: string; type: string; question: string;
  summary: string; note: string;
};

const CATS = ["感情", "事业", "财运", "学业", "健康", "综合"];

export default function DivinationSite() {
  const [tab, setTab] = useState<TabKey>("home");
  const [question, setQuestion] = useState("");
  const [cat, setCat] = useState("综合");
  const [calmDone, setCalmDone] = useState(false);
  const [calmCount, setCalmCount] = useState(3);

  // 通用历史
  const [history, setHistory] = useState<HistoryItem[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("xy_history_v2");
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);
  const addHistory = (type: string, summary: string) => {
    const item: HistoryItem = {
      id: String(Date.now()), time: new Date().toLocaleString(),
      type, question: question || "未填写具体问题", summary, note: ""
    };
    const next = [item, ...history].slice(0, 20);
    setHistory(next);
    try { localStorage.setItem("xy_history_v2", JSON.stringify(next)); } catch {}
  };
  const updateNote = (id: string, note: string) => {
    const next = history.map((h) => (h.id === id ? { ...h, note } : h));
    setHistory(next);
    try { localStorage.setItem("xy_history_v2", JSON.stringify(next)); } catch {}
  };

  // 各模块结果状态
  const [dailySign, setDailySign] = useState<any>(null);
  const [mNums, setMNums] = useState(["36", "18", "9"]);
  const [mRes, setMRes] = useState<any>(null);
  const [diceRolling, setDiceRolling] = useState(false);

  const [tarotSpread, setTarotSpread] = useState<"single" | "three">("three");
  const [tarotFan, setTarotFan] = useState<DrawnTarot[]>([]);
  const [tarotPicked, setTarotPicked] = useState<DrawnTarot[]>([]);
  const [tarotShuffling, setTarotShuffling] = useState(false);

  const [liuCoins, setLiuCoins] = useState<number[][]>([]);
  const [liuShaking, setLiuShaking] = useState(false);
  const [liuRes, setLiuRes] = useState<any>(null);

  const [bForm, setBForm] = useState({ y: "2003", m: "6", d: "15", h: "10", g: "女" });
  const [bRes, setBRes] = useState<any>(null);

  const [zwPalaces] = useState(getZiweiPalaces());
  const [zwSelected, setZwSelected] = useState<number>(0);
  const [qmGrid] = useState(getQimenGrid());
  const [qmSelected, setQmSelected] = useState<number>(0);

  const [zForm, setZForm] = useState({ m: "8", d: "15" });
  const [zRes, setZRes] = useState<any>(null);

  // 分享卡 & 追问 & 术语弹窗
  const [shareData, setShareData] = useState<{ title: string; summary: string; advice: string } | null>(null);
  const [termTip, setTermTip] = useState<string | null>(null);
  const [followInput, setFollowInput] = useState("");
  const [followList, setFollowList] = useState<string[]>([]);

  // 静心倒计时
  useEffect(() => {
    if (calmDone) return;
    if (calmCount <= 0) { setCalmDone(true); return; }
    const t = setTimeout(() => setCalmCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [calmCount, calmDone]);

  const goTab = (t: TabKey) => {
    setTab(t); setCalmDone(false); setCalmCount(3); setFollowList([]); setFollowInput("");
  };

  const qualityTip = question.length === 0 ? "建议输入一个具体问题，例如：这段关系接下来如何沟通？" :
    question.length < 6 ? "问题偏简略，补充背景与时间范围会更聚焦。" :
    question.length > 50 ? "已超过50字，建议保留最核心的一句。" : "问题清晰度良好，保持「一事一占」更聚焦。";

  // 梅花起卦
  const runMeihua = (mode: "manual" | "time" | "random") => {
    let a = Number(mNums[0]), b = Number(mNums[1]), c = Number(mNums[2]);
    if (mode === "time") {
      const now = new Date();
      a = now.getHours() || 1; b = now.getMinutes() || 1; c = now.getSeconds() || 1;
      setMNums([String(a), String(b), String(c)]);
    } else if (mode === "random") {
      a = Math.floor(Math.random() * 99) + 1; b = Math.floor(Math.random() * 99) + 1; c = Math.floor(Math.random() * 6) + 1;
      setMNums([String(a), String(b), String(c)]);
    }
    if (!a || !b || !c) return;
    setDiceRolling(true);
    setTimeout(() => {
      const res = calcMeihua(a, b, c);
      setMRes(res); setDiceRolling(false);
      addHistory("梅花易数", `[${cat}] ${res.summary}`);
    }, 700);
  };

  // 塔罗洗牌+扇形抽牌
  const startTarotShuffle = () => {
    setTarotShuffling(true); setTarotPicked([]);
    setTimeout(() => {
      const count = tarotSpread === "single" ? 1 : 3;
      setTarotFan(drawTarotCards(10, tarotSpread));
      setTarotShuffling(false);
    }, 800);
  };
  const pickFanCard = (idx: number) => {
    const need = tarotSpread === "single" ? 1 : 3;
    if (tarotPicked.length >= need || tarotFan[idx].picked) return;
    const picked = { ...tarotFan[idx], revealed: true };
    const nextPicked = [...tarotPicked, picked];
    setTarotFan((prev) => prev.map((c, i) => (i === idx ? picked : c)));
    setTarotPicked(nextPicked);
    if (nextPicked.length === need) {
      addHistory("塔罗占卜", `[${cat}] ` + nextPicked.map((p) => `${p.posName}:${p.card.name}(${p.isReversed ? "逆" : "正"})`).join(" / "));
    }
  };

  // 六爻摇铜钱
  const shakeOneLine = () => {
    if (liuCoins.length >= 6 || liuShaking) return;
    setLiuShaking(true);
    setTimeout(() => {
      const coins = [Math.random() > 0.5 ? 1 : 0, Math.random() > 0.5 ? 1 : 0, Math.random() > 0.5 ? 1 : 0];
      const next = [...liuCoins, coins];
      setLiuCoins(next); setLiuShaking(false);
      if (next.length === 6) {
        const res = calcLiuyao(next);
        setLiuRes(res);
        addHistory("六爻占卜", `[${cat}] 本卦【${res.ben}】变【${res.bian}】，${res.trend}`);
      }
    }, 600);
  };

  const runBazi = () => {
    const y = Number(bForm.y), m = Number(bForm.m), d = Number(bForm.d), h = Number(bForm.h);
    if (!y || !m || !d) return;
    const res = calcBazi(y, m, d, h || 0, bForm.g);
    setBRes(res);
    addHistory("八字排盘", `[${cat}] 日主${res.dayMaster}，${res.summary.slice(0, 40)}...`);
  };

  const runXingzuo = () => {
    const m = Number(zForm.m), d = Number(zForm.d);
    if (!m || !d) return;
    const res = getZodiacInfo(m, d);
    setZRes(res);
    addHistory("星座运势", `[${cat}] ${res.name}：爱情${res.scores.爱情} 事业${res.scores.事业}`);
  };

  const drawDaily = () => {
    const s = getDailySign(new Date().getDate() * 17 + Math.floor(Math.random() * 50));
    setDailySign(s);
    addHistory("每日一签", `${s.level} 第${s.num}签`);
  };

  const renderMeihuaLines = (lines: number[], moving?: number, offset = 0) => (
    <div style={{ display: "flex", flexDirection: "column-reverse", gap: 6, width: 100 }}>
      {lines.map((v, idx) => {
        const pos = offset + idx + 1;
        const isMove = moving === pos;
        return (
          <div key={idx} style={{ height: 10, display: "flex", alignItems: "center", filter: isMove ? "drop-shadow(0 0 6px #ffb347)" : "none" }}>
            {v === 1 ? (
              <div style={{ width: "100%", height: 7, background: isMove ? "#ffb347" : "#f5d08a", borderRadius: 2 }} />
            ) : (
              <div style={{ width: "100%", display: "flex", justifyContent: "space-between" }}>
                <span style={{ width: "43%", height: 7, background: isMove ? "#ffb347" : "#f5d08a", borderRadius: 2 }} />
                <span style={{ width: "43%", height: 7, background: isMove ? "#ffb347" : "#f5d08a", borderRadius: 2 }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const TabBtn = ({ k, label }: { k: TabKey; label: string }) => (
    <button className={`nav-pill ${tab === k ? "active" : ""}`} onClick={() => goTab(k)}>{label}</button>
  );

  return (
    <div className="xy-page">
      <style>{`
        *{box-sizing:border-box}
        body{margin:0;background:#080c15;color:#f3e8d2;font-family:"PingFang SC","Microsoft YaHei",sans-serif}
        .xy-page{min-height:100vh;background:radial-gradient(circle at 50% 0%,#1e2742 0%,#080c15 62%);padding-bottom:70px}
        .wrap{max-width:920px;margin:0 auto;padding:18px 14px}
        .brand{text-align:center;padding:14px 0 6px}
        .brand h1{margin:0;color:#f5d08a;letter-spacing:6px;font-size:28px;text-shadow:0 0 18px rgba(245,208,138,.35)}
        .brand p{margin:6px 0 0;font-size:12px;color:#9aa7c4}
        .top-bar{display:flex;justify-content:space-between;align-items:center;background:rgba(18,24,40,.78);border:1px solid rgba(245,208,138,.22);border-radius:12px;padding:8px 14px;margin:12px 0;font-size:12px;color:#c8d2e8}
        .nav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:12px 0 18px}
        .nav-pill{background:rgba(245,208,138,.07);border:1px solid rgba(245,208,138,.32);color:#f5d08a;padding:7px 13px;border-radius:99px;cursor:pointer;font-size:13px;transition:.2s}
        .nav-pill.active,.nav-pill:hover{background:#f5d08a;color:#0b0f19;font-weight:700}
        .panel{background:rgba(16,22,38,.9);border:1px solid rgba(245,208,138,.24);border-radius:16px;padding:20px;margin-bottom:16px;box-shadow:0 12px 32px rgba(0,0,0,.4)}
        .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        .grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
        @media(max-width:640px){.grid-2,.grid-3{grid-template-columns:1fr}}
        .entry{cursor:pointer;text-align:center;padding:20px 12px;transition:.2s}
        .entry:hover{transform:translateY(-4px);border-color:#f5d08a}
        .entry .ico{font-size:30px;margin-bottom:6px}
        .entry h3{margin:4px 0;color:#f5d08a;font-size:16px}
        .entry p{margin:0;font-size:12px;color:#9aa7c4;line-height:1.5}
        .inp,.sel{background:#0c1220;border:1px solid rgba(245,208,138,.32);color:#f3e8d2;padding:9px 12px;border-radius:9px;font-size:14px;outline:none}
        .btn{background:linear-gradient(135deg,#f5d08a,#d5a64c);border:none;color:#111624;padding:9px 18px;border-radius:9px;font-weight:700;cursor:pointer;font-size:13px}
        .btn-ghost{background:transparent;border:1px solid rgba(245,208,138,.45);color:#f5d08a;padding:9px 15px;border-radius:9px;cursor:pointer;font-size:13px}
        .tag{display:inline-block;padding:4px 10px;border-radius:99px;border:1px solid rgba(245,208,138,.3);font-size:12px;cursor:pointer;margin-right:6px;margin-bottom:6px;color:#c9d3e8}
        .tag.active{background:#f5d08a;color:#101520;font-weight:700}
        .term{border-bottom:1px dashed #f5d08a;cursor:pointer;color:#f5d08a}
        .breath{width:86px;height:86px;border-radius:50%;margin:14px auto;background:radial-gradient(circle,#f5d08a55,#f5d08a11);border:1px solid #f5d08a88;animation:breath 3s ease-in-out infinite;display:flex;align-items:center;justify-content:center;color:#f5d08a;font-size:13px}
        @keyframes breath{0%,100%{transform:scale(.85);opacity:.6}50%{transform:scale(1.12);opacity:1}}
        .dice{display:inline-flex;gap:10px;font-size:30px;color:#f5d08a;margin:8px 0}
        .rolling{animation:roll .35s infinite}
        @keyframes roll{0%{transform:rotate(0) translateY(0)}50%{transform:rotate(25deg) translateY(-5px)}100%{transform:rotate(-10deg) translateY(0)}}
        .fan{display:flex;justify-content:center;margin:18px 0;perspective:1000px;flex-wrap:wrap;gap:8px}
        .card3d{width:74px;height:112px;perspective:800px;cursor:pointer;transition:.3s}
        .card3d:hover{transform:translateY(-10px)}
        .card-inner{width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform .6s}
        .card-inner.flip{transform:rotateY(180deg)}
        .face{position:absolute;inset:0;backface-visibility:hidden;border-radius:10px;border:1px solid rgba(245,208,138,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:5px;font-size:10px}
        .back{background:linear-gradient(145deg,#1c2540,#0d1220);color:#f5d08a;font-size:22px}
        .front{transform:rotateY(180deg);background:linear-gradient(160deg,#261f38,#111829);color:#f3e8d2}
        .coin{width:34px;height:34px;border-radius:50%;border:2px solid #f5d08a;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#f5d08a;background:#141c2e}
        .radar{display:flex;gap:8px;align-items:flex-end;height:120px;margin:14px 0}
        .bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:12px;color:#aebad4}
        .bar{width:100%;background:linear-gradient(180deg,#f5d08a,#8a6b2b);border-radius:6px 6px 0 0;transition:.4s}
        .palace-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
        .palace{background:#0e1424;border:1px solid rgba(245,208,138,.25);border-radius:10px;padding:10px;cursor:pointer;font-size:12px;text-align:center}
        .palace.active{border-color:#f5d08a;background:rgba(245,208,138,.12)}
        .qimen-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
        .qcell{background:#0e1424;border:1px solid rgba(245,208,138,.25);border-radius:10px;padding:10px;cursor:pointer;text-align:center;font-size:12px}
        .qcell.active{border-color:#f5d08a;background:rgba(245,208,138,.12)}
        .advice{background:rgba(245,208,138,.09);border-left:3px solid #f5d08a;padding:10px 14px;border-radius:8px;font-size:13px;line-height:1.7;color:#eadcc2;margin-top:10px}
        .modal{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;z-index:99}
        .share-card{width:320px;background:linear-gradient(160deg,#1b233c,#0d1220);border:2px solid #f5d08a;border-radius:18px;padding:24px;text-align:center;box-shadow:0 0 40px rgba(245,208,138,.25)}
        .hist-item{border-bottom:1px dashed rgba(255,255,255,.09);padding:10px 0;font-size:12px;color:#b8c3db}
        .disclaimer{text-align:center;font-size:12px;color:#7e8aa5;margin-top:18px;line-height:1.6}
      `}</style>

      <div className="wrap">
        <header className="brand">
          <h1>星爻 · 玄学占卜馆</h1>
          <p>东方术数 × 西方塔罗 · 轻仪式感交互 · 仅供娱乐与自我觉察参考</p>
        </header>

        <div className="top-bar">
          <span>📅 {"今日"} · 今日节气/月相提醒：宜静心整理，忌冲动决策</span>
          <span style={{ color: "#f5d08a" }}>累计记录：{history.length} 条</span>
        </div>

        <nav className="nav">
          <TabBtn k="home" label="首页" />
          <TabBtn k="meihua" label="梅花易数" />
          <TabBtn k="tarot" label="塔罗占卜" />
          <TabBtn k="liuyao" label="六爻铜钱" />
          <TabBtn k="bazi" label="八字排盘" />
          <TabBtn k="xingzuo" label="星座运势" />
          <TabBtn k="daily" label="每日一签" />
          <TabBtn k="ziwei" label="紫微斗数" />
          <TabBtn k="qimen" label="奇门遁甲" />
        </nav>

        {/* 仪式感静心页（非首页且未静心完成时显示） */}
        {tab !== "home" && !calmDone && (
          <div className="panel" style={{ textAlign: "center" }}>
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>仪式感 · 静心准备</h3>
            <div className="breath">{calmCount > 0 ? `${calmCount}s` : "静"}</div>
            <p style={{ fontSize: 13, color: "#a9b4cc" }}>请在心中默念你的问题，保持「一事一占」，呼吸放缓…</p>
            <button className="btn-ghost" onClick={() => setCalmDone(true)}>跳过静心，直接进入</button>
          </div>
        )}

        {/* 问题引导层（核心占卜模块共用） */}
        {tab !== "home" && calmDone && ["meihua", "tarot", "liuyao", "bazi", "ziwei", "qimen"].includes(tab) && (
          <div className="panel">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: "#9aa7c4", lineHeight: "26px" }}>问题分类：</span>
              {CATS.map((c) => (
                <span key={c} className={`tag ${cat === c ? "active" : ""}`} onClick={() => setCat(c)}>{c}</span>
              ))}
            </div>
            <input
              className="inp" style={{ width: "100%", marginBottom: 6 }}
              maxLength={50} value={question} onChange={(e) => setQuestion(e.target.value)}
              placeholder="请输入具体问题（50字内），如：下个月面试能否顺利通过？"
            />
            <div style={{ fontSize: 12, color: question.length > 50 ? "#ff8a8a" : "#9aa7c4" }}>
              {qualityTip}（{question.length}/50）
            </div>
          </div>
        )}

        {/* ==================== 首页 ==================== */}
        {tab === "home" && (
          <>
            <div className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ color: "#f5d08a", fontWeight: 700 }}>☀️ 今日运势轻提醒</div>
                <div style={{ fontSize: 12, color: "#a9b4cc", marginTop: 4 }}>星座日运 / 每日一签 / 八字排盘 / 塔罗与梅花易数全模块已开放</div>
              </div>
              <button className="btn" onClick={() => goTab("daily")}>抽今日一签</button>
            </div>

            <div className="grid-2">
              {[
                { k: "meihua", ico: "☯", t: "梅花易数 · 一事一占", d: "三数/时间/随机起卦，骰子动画，本卦·互卦·变卦·体用生克" },
                { k: "tarot", ico: "✦", t: "塔罗牌占卜", d: "单张/三张牌阵，扇形选牌 + 3D翻牌 + 78张正逆位解读" },
                { k: "liuyao", ico: "🪙", t: "六爻铜钱", d: "三枚铜钱摇六次动画，从下往上成卦，看动爻变卦与趋势" },
                { k: "bazi", ico: "📜", t: "八字排盘", d: "四柱干支、十神简示、五行柱状可视化与平衡建议" },
                { k: "xingzuo", ico: "⭐", t: "星座运势", d: "太阳星座计算、四维运势指数、幸运色/数字与配对" },
                { k: "daily", ico: "🎋", t: "每日一签", d: "签号、签诗、宜忌与温和解签，适合每日留存打卡" },
                { k: "ziwei", ico: "🔮", t: "紫微斗数 · 十二宫", d: "可视化十二宫盘面，点击宫位查看星曜与解读" },
                { k: "qimen", ico: "🧭", t: "奇门遁甲 · 九宫", d: "九宫格八门九星八神盘面，点击格位看详解" },
              ].map((m) => (
                <div key={m.k} className="panel entry" onClick={() => goTab(m.k as TabKey)}>
                  <div className="ico">{m.ico}</div>
                  <h3>{m.t}</h3>
                  <p>{m.d}</p>
                </div>
              ))}
            </div>

            <div className="panel">
              <h3 style={{ color: "#f5d08a", marginTop: 0, fontSize: 16 }}>占卜历史时间轴 · 复盘记录（仅保存在本机浏览器，他人设备不可见）</h3>
              {history.length === 0 ? <p style={{ fontSize: 13, color: "#8892aa" }}>暂无记录，体验任一占卜后会自动生成可复盘记录。所有记录仅保存在当前浏览器本地，不上传服务器，换设备或清缓存后不会同步。所有记录仅保存在当前浏览器本地，不上传服务器，换设备或清缓存后不会同步。所有记录仅保存在当前浏览器本地，不上传服务器，换设备或清缓存后不会同步。</p> :
                history.map((h) => (
                  <div key={h.id} className="hist-item">
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <strong style={{ color: "#f5d08a" }}>[{h.type}]</strong>
                      <span>{h.time}</span>
                    </div>
                    <div style={{ margin: "4px 0" }}>问题：{h.question}</div>
                    <div>{h.summary}</div>
                    <input
                      className="inp" style={{ width: "100%", marginTop: 6, fontSize: 12, padding: "6px 8px" }}
                      placeholder="复盘备注：过几天回来记录应验情况与感受…"
                      value={h.note} onChange={(e) => updateNote(h.id, e.target.value)}
                    />
                  </div>
                ))}
            </div>
          </>
        )}

        {/* ==================== 梅花易数 ==================== */}
        {tab === "meihua" && calmDone && (
          <>
            <div className="panel">
              <h3 style={{ color: "#f5d08a", marginTop: 0 }}>梅花易数 · 三数起卦</h3>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {mNums.map((v, i) => (
                  <input key={i} className="inp" type="number" style={{ width: 90 }} value={v}
                    onChange={(e) => setMNums((p) => p.map((x, idx) => (idx === i ? e.target.value : x)))}
                    placeholder={`数${i + 1}`} />
                ))}
                <button className="btn" onClick={() => runMeihua("manual")}>报数起卦</button>
                <button className="btn-ghost" onClick={() => runMeihua("time")}>以当前时间起卦</button>
                <button className="btn-ghost" onClick={() => runMeihua("random")}>随机起卦</button>
              </div>
              {diceRolling && <div className="dice rolling">🎲 🎲 🎲</div>}
            </div>

            {mRes && (
              <div className="panel">
                <h3 style={{ color: "#f5d08a", marginTop: 0 }}>卦象分层解读</h3>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center", margin: "12px 0" }}>
                  <div style={{ textAlign: "center" }}>
                    {renderMeihuaLines(mRes.topLines, mRes.moving, 3)}
                    {renderMeihuaLines(mRes.bottomLines, mRes.moving, 0)}
                    <div style={{ fontSize: 12, color: "#a9b4cc", marginTop: 6 }}>本卦：{mRes.ben}</div>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    {renderMeihuaLines(mRes.bt, undefined, 3)}
                    {renderMeihuaLines(mRes.bb, undefined, 0)}
                    <div style={{ fontSize: 12, color: "#a9b4cc", marginTop: 6 }}>变卦：{mRes.bian}</div>
                  </div>
                </div>
                <div style={{ fontSize: 17, color: "#f5d08a", fontWeight: 700, marginBottom: 8 }}>
                  一句话结论：{mRes.relation.label}（{mRes.relation.level}）
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.8 }}>{mRes.summary}</p>
                <details style={{ marginTop: 10 }}>
                  <summary style={{ cursor: "pointer", color: "#f5d08a", fontSize: 13 }}>展开详细分析（体用生克 / 互卦过程 / 爻辞）</summary>
                  <p style={{ fontSize: 13, lineHeight: 1.8, color: "#d6deee" }}>
                    体卦：{mRes.tiName}；用卦：{mRes.yongName}；互卦【{mRes.hu}】提示过程变化；
                    <span className="term" onClick={() => setTermTip(TERMS.体用)}>体用</span>关系为「{mRes.relation.label}」，{mRes.relation.desc}
                  </p>
                  <p style={{ fontSize: 13, lineHeight: 1.8, color: "#d6deee" }}>{mRes.yaoText}</p>
                </details>
                <div className="advice">
                  <strong>今日可行的一小步：</strong>针对「{cat}」类问题，先写下你能控制的1个具体行动，在24小时内完成，再观察变化。
                </div>
                <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                  <button className="btn" onClick={() => setShareData({ title: `梅花易数 · ${mRes.ben}`, summary: mRes.summary, advice: `体用：${mRes.relation.label}｜${mRes.relation.desc}` })}>生成分享卡</button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== 塔罗 ==================== */}
        {tab === "tarot" && calmDone && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>塔罗牌占卜（78张牌库 · 正逆位）</h3>
            <div style={{ marginBottom: 10 }}>
              <span className={`tag ${tarotSpread === "single" ? "active" : ""}`} onClick={() => setTarotSpread("single")}>单张·每日运势</span>
              <span className={`tag ${tarotSpread === "three" ? "active" : ""}`} onClick={() => setTarotSpread("three")}>三张·过去现在未来</span>
              <button className="btn" onClick={startTarotShuffle}>{tarotShuffling ? "洗牌中..." : "洗牌并展开扇形牌背"}</button>
            </div>

            {tarotFan.length > 0 && tarotPicked.length < (tarotSpread === "single" ? 1 : 3) && (
              <div>
                <p style={{ fontSize: 13, color: "#a9b4cc" }}>请在下方扇形牌背中选择 {tarotSpread === "single" ? 1 : 3} 张牌：</p>
                <div className="fan">
                  {tarotFan.map((c, i) => (
                    <div key={i} className="card3d" onClick={() => pickFanCard(i)}>
                      <div className="card-inner"><div className="face back">✦</div></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tarotPicked.length > 0 && (
              <div className="grid-3" style={{ marginTop: 14 }}>
                {tarotPicked.map((p, i) => (
                  <div key={i} className="card3d" style={{ width: "100%", height: 190, cursor: "default" }}>
                    <div className="card-inner flip">
                      <div className="face back">✦</div>
                      <div className="face front">
                        <div style={{ color: "#9aa7c4" }}>{p.posName}</div>
                        <div style={{ color: "#f5d08a", fontWeight: 700, margin: "4px 0" }}>{p.card.name}</div>
                        <div style={{ color: p.isReversed ? "#ff9f9f" : "#8be3b4" }}>{p.isReversed ? "逆位" : "正位"}</div>
                        <div>{(p.isReversed ? p.card.reversed : p.card.upright).join(" · ")}</div>
                        <div style={{ color: "#8892aa", marginTop: 4 }}>{p.card.arcana}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tarotPicked.length === (tarotSpread === "single" ? 1 : 3) && (
              <div className="advice">
                <strong>情境化解读：</strong>
                结合你关注的「{cat}」问题，{tarotPicked[tarotPicked.length - 1].card.name}（{tarotPicked[tarotPicked.length - 1].isReversed ? "逆位" : "正位"}）提醒：
                {tarotPicked[tarotPicked.length - 1].card.desc} 先从小范围试探与沟通开始，不必强求一步到位。
                <div style={{ marginTop: 10 }}>
                  <button className="btn" onClick={() => setShareData({
                    title: "塔罗牌阵 · 星爻指引",
                    summary: tarotPicked.map((p) => `${p.posName}:${p.card.name}(${p.isReversed ? "逆" : "正"})`).join(" / "),
                    advice: tarotPicked[0].card.desc
                  })}>生成分享卡</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 六爻 ==================== */}
        {tab === "liuyao" && calmDone && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>六爻占卜 · 三枚铜钱摇六次</h3>
            <div style={{ marginBottom: 12 }}>
              <button className="btn" onClick={shakeOneLine} disabled={liuCoins.length >= 6 || liuShaking}>
                {liuShaking ? "铜钱摇动中..." : liuCoins.length >= 6 ? "六爻已成" : `摇第 ${liuCoins.length + 1} 爻`}
              </button>
              <button className="btn-ghost" style={{ marginLeft: 8 }} onClick={() => { setLiuCoins([]); setLiuRes(null); }}>重新摇卦</button>
            </div>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              {[0, 1, 2].map((i) => <span key={i} className={`coin ${liuShaking ? "rolling" : ""}`}>铜</span>)}
            </div>
            {liuCoins.length > 0 && (
              <div style={{ fontSize: 13, color: "#d6deee", lineHeight: 1.8 }}>
                {liuCoins.map((c, i) => (
                  <div key={i}>第{i + 1}摇：{c.map((x) => (x ? "背" : "字")).join(" ")} → {c.filter((x) => x === 1).length === 3 ? "老阳(动)" : c.filter((x) => x === 1).length === 2 ? "少阴" : c.filter((x) => x === 1).length === 1 ? "少阳" : "老阴(动)"}</div>
                ))}
              </div>
            )}
            {liuRes && (
              <div style={{ marginTop: 14 }}>
                <div style={{ color: "#f5d08a", fontWeight: 700, fontSize: 16 }}>本卦【{liuRes.ben}】 → 变卦【{liuRes.bian}】</div>
                <p style={{ fontSize: 14 }}>动爻数：{liuRes.movingCount}。{liuRes.trend}</p>
                <div className="advice">结合「{cat}」类问题：先稳住核心目标，避免因短期波动频繁改计划；可关注沟通与时间节点。</div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 八字 ==================== */}
        {tab === "bazi" && calmDone && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>八字排盘 · 四柱与五行可视化</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <input className="inp" style={{ width: 80 }} value={bForm.y} onChange={(e) => setBForm({ ...bForm, y: e.target.value })} placeholder="年" />
              <input className="inp" style={{ width: 65 }} value={bForm.m} onChange={(e) => setBForm({ ...bForm, m: e.target.value })} placeholder="月" />
              <input className="inp" style={{ width: 65 }} value={bForm.d} onChange={(e) => setBForm({ ...bForm, d: e.target.value })} placeholder="日" />
              <input className="inp" style={{ width: 75 }} value={bForm.h} onChange={(e) => setBForm({ ...bForm, h: e.target.value })} placeholder="时辰(0-23)" />
              <select className="sel" value={bForm.g} onChange={(e) => setBForm({ ...bForm, g: e.target.value })}>
                <option value="女">女</option><option value="男">男</option>
              </select>
              <button className="btn" onClick={runBazi}>开始排盘</button>
            </div>
            {bRes && (
              <>
                <div className="grid-2" style={{ marginTop: 10 }}>
                  {bRes.pillars.map((p: any) => (
                    <div key={p.label} className="panel" style={{ margin: 0, textAlign: "center", padding: 12 }}>
                      <div style={{ fontSize: 12, color: "#9aa7c4" }}>{p.label}</div>
                      <div style={{ fontSize: 22, color: "#f5d08a", fontWeight: 700 }}>{p.gan}{p.zhi}</div>
                    </div>
                  ))}
                </div>
                <h4 style={{ color: "#f5d08a", marginBottom: 4 }}>五行旺衰分布（柱状可视化）</h4>
                <div className="radar">
                  {Object.entries(bRes.wxCount).map(([k, v]) => (
                    <div key={k} className="bar-col">
                      <div className="bar" style={{ height: `${Math.max(14, Number(v) * 24)}px` }} />
                      <span>{k}({String(v)})</span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 14 }}><strong>日主：</strong>{bRes.dayMaster}；{bRes.summary}</p>
                <div className="advice">{bRes.advice}</div>
                <p style={{ fontSize: 12, color: "#8892aa" }}>{bRes.note}</p>
              </>
            )}
          </div>
        )}

        {/* ==================== 星座 ==================== */}
        {tab === "xingzuo" && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>星座运势 · 每日/每周/每月</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <input className="inp" style={{ width: 80 }} value={zForm.m} onChange={(e) => setZForm({ ...zForm, m: e.target.value })} placeholder="出生月" />
              <input className="inp" style={{ width: 80 }} value={zForm.d} onChange={(e) => setZForm({ ...zForm, d: e.target.value })} placeholder="出生日" />
              <button className="btn" onClick={runXingzuo}>查看星座运势</button>
            </div>
            {zRes && (
              <>
                <h4 style={{ color: "#f5d08a", margin: "10px 0 4px" }}>{zRes.name} · {zRes.trait}</h4>
                <p style={{ fontSize: 13, color: "#c9d3e8" }}>{zRes.desc}</p>
                <div className="radar">
                  {Object.entries(zRes.scores).map(([k, v]) => (
                    <div key={k} className="bar-col">
                      <div className="bar" style={{ height: `${Number(v)}px` }} />
                      <span>{k} {String(v)}</span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 13 }}>幸运色：{zRes.luckyColor} ｜ 幸运数字：{zRes.luckyNum} ｜ 速配星座：{zRes.match}</p>
                <div className="advice">{zRes.note}</div>
              </>
            )}
          </div>
        )}

        {/* ==================== 每日一签 ==================== */}
        {tab === "daily" && (
          <div className="panel" style={{ textAlign: "center" }}>
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>每日一签 · 抽签解签</h3>
            <button className="btn" onClick={drawDaily}>抽取今日签</button>
            {dailySign && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 20, color: "#f5d08a", fontWeight: 700 }}>{dailySign.level} · 第 {dailySign.num} 签</div>
                <p style={{ fontSize: 17, letterSpacing: 2, color: "#f3e8d2" }}>「{dailySign.poem}」</p>
                <p style={{ fontSize: 14, color: "#c9d3e8" }}>{dailySign.read}</p>
                <div className="advice" style={{ textAlign: "left" }}>
                  <div>宜：{dailySign.yi}</div>
                  <div>忌：{dailySign.ji}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 紫微 ==================== */}
        {tab === "ziwei" && calmDone && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>紫微斗数 · 十二宫盘面（点击宫位解读）</h3>
            <div className="palace-grid">
              {zwPalaces.map((p, i) => (
                <div key={p.palace} className={`palace ${zwSelected === i ? "active" : ""}`} onClick={() => setZwSelected(i)}>
                  <div style={{ color: "#f5d08a", fontWeight: 700 }}>{p.palace}</div>
                  <div style={{ fontSize: 11, color: "#9aa7c4" }}>{p.branch}</div>
                  <div style={{ fontSize: 11, marginTop: 4 }}>{p.star}</div>
                </div>
              ))}
            </div>
            <div className="advice" style={{ marginTop: 14 }}>{zwPalaces[zwSelected].text}</div>
            <p style={{ fontSize: 12, color: "#8892aa" }}>注：当前为十二宫交互演示盘；完整紫微排盘可后续接入 iztro 开源库按出生时间生成。</p>
          </div>
        )}

        {/* ==================== 奇门 ==================== */}
        {tab === "qimen" && calmDone && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0 }}>奇门遁甲 · 九宫格盘面（点击格位详解）</h3>
            <div className="qimen-grid">
              {qmGrid.map((g, i) => (
                <div key={g.gong} className={`qcell ${qmSelected === i ? "active" : ""}`} onClick={() => setQmSelected(i)}>
                  <div style={{ color: "#f5d08a", fontWeight: 700 }}>宫{g.gong} · {g.door}</div>
                  <div style={{ fontSize: 11, color: "#9aa7c4" }}>{g.star} / {g.god}</div>
                </div>
              ))}
            </div>
            <div className="advice" style={{ marginTop: 14 }}>{qmGrid[qmSelected].advice}</div>
            <p style={{ fontSize: 12, color: "#8892aa" }}>注：当前为九宫盘面交互演示；完整时家奇门起局可后续扩展。</p>
          </div>
        )}

        {/* AI追问层（有结果或非首页时展示） */}
        {tab !== "home" && (
          <div className="panel">
            <h3 style={{ color: "#f5d08a", marginTop: 0, fontSize: 15 }}>AI 辅助解读 · 针对本次盘面追问</h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="inp" style={{ flex: 1 }} value={followInput} onChange={(e) => setFollowInput(e.target.value)} placeholder="如：那我接下来一周具体该怎么做？" />
              <button className="btn" onClick={() => {
                if (!followInput.trim()) return;
                const ctx = mRes?.summary || (tarotPicked[0] ? `塔罗：${tarotPicked[0].card.name}` : `当前模块：${tab}`);
                const reply = localAiReply(question, ctx, followInput);
                setFollowList((p) => [reply, ...p]);
                setFollowInput("");
              }}>追问</button>
            </div>
            {followList.map((r, i) => (
              <pre key={i} style={{ whiteSpace: "pre-wrap", fontSize: 13, color: "#d6deee", background: "#0c1220", padding: 12, borderRadius: 10, marginTop: 10, fontFamily: "inherit" }}>{r}</pre>
            ))}
            <p style={{ fontSize: 11, color: "#7e8aa5", marginBottom: 0 }}>当前为本地情境解读引擎（零成本）；可扩展接入大模型 API 生成更丰富回复。</p>
          </div>
        )}

        <p className="disclaimer">
          免责声明：本作品仅供娱乐与自我觉察参考，不构成医疗、法律、投资等专业建议。占卜结果不具备决定现实行动的唯一效力，请理性看待并自主决策。
        </p>
      </div>

      {/* 术语弹窗 */}
      {termTip && (
        <div className="modal" onClick={() => setTermTip(null)}>
          <div className="panel" style={{ maxWidth: 360 }} onClick={(e) => e.stopPropagation()}>
            <h4 style={{ color: "#f5d08a", marginTop: 0 }}>术语解释</h4>
            <p style={{ fontSize: 13, lineHeight: 1.7 }}>{termTip}</p>
            <button className="btn" onClick={() => setTermTip(null)}>知道了</button>
          </div>
        </div>
      )}

      {/* 分享卡弹窗 */}
      {shareData && (
        <div className="modal" onClick={() => setShareData(null)}>
          <div className="share-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 12, color: "#9aa7c4", letterSpacing: 2 }}>星爻 · 玄学占卜馆</div>
            <h3 style={{ color: "#f5d08a", margin: "10px 0" }}>{shareData.title}</h3>
            <p style={{ fontSize: 13, lineHeight: 1.7, color: "#f3e8d2" }}>{shareData.summary}</p>
            <div style={{ background: "rgba(245,208,138,.1)", padding: 10, borderRadius: 8, fontSize: 12, color: "#e9dcc2", margin: "12px 0" }}>
              {shareData.advice}
            </div>
            <div style={{ fontSize: 11, color: "#8892aa" }}>{"今日"} · 仅供娱乐参考</div>
            <div style={{ margin: "12px 0", fontSize: 11, color: "#f5d08a" }}>扫码或访问：星爻轻占卜</div>
            <button className="btn" onClick={() => setShareData(null)}>关闭（可截图保存分享）</button>
          </div>
        </div>
      )}
    </div>
  );
}