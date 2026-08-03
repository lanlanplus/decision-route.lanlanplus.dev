"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type View = "today" | "review" | "week" | "plan";
type Item = { id: number; name: string; time: string; weekdays: number[] };
type RecordMap = Record<number, number>;

const weekdayNames = ["一", "二", "三", "四", "五", "六", "日"];
const hesitation = ["完全没犹豫", "犹豫了一下", "犹豫很久", "靠意志力硬做"];
const seedItems: Item[] = [
  { id: 1, name: "喝一杯水", time: "07:30", weekdays: [1, 2, 3, 4, 5, 6, 7] },
  { id: 2, name: "写下三件事", time: "09:00", weekdays: [1, 2, 3, 4, 5] },
  { id: 3, name: "摊开瑜伽垫", time: "20:00", weekdays: [1, 2, 3, 4, 5] },
  { id: 4, name: "放好明天的衣服", time: "22:00", weekdays: [1, 2, 3, 4, 5, 7] },
];

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const stored = localStorage.getItem(key);
    if (stored) setValue(JSON.parse(stored));
  }, [key]);
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue] as const;
}

function Trail({ items, records, compact = false }: { items: Item[]; records: RecordMap; compact?: boolean }) {
  const points = [[22, 142], [95, 54], [180, 105], [286, 34]];
  const current = Math.min(Object.keys(records).length, Math.max(items.length - 1, 0));
  return (
    <div className={`trail-card ${compact ? "compact" : ""}`} aria-label="路线进度图">
      <svg viewBox="0 0 320 176" role="img">
        <path className="trail-base" d="M22 142 C60 120 48 70 95 54 C142 39 133 112 180 105 C231 97 224 42 286 34" />
        <path className="trail-done" d="M22 142 C60 120 48 70 95 54 C142 39 133 112 180 105 C231 97 224 42 286 34" pathLength="100" style={{ strokeDasharray: `${items.length ? (current / Math.max(items.length - 1, 1)) * 100 : 0} 100` }} />
        {items.slice(0, 4).map((item, index) => {
          const done = records[item.id];
          const now = index === current && !done;
          const [cx, cy] = points[index];
          return <g key={item.id}>
            {now && <circle cx={cx} cy={cy} r="21" className="current-ring" />}
            <circle cx={cx} cy={cy} r={now ? 15 : 11} className={done ? "point done" : now ? "point now" : "point future"} />
            <text x={cx} y={cy + 4} textAnchor="middle" className="point-text">{done ? "✓" : now ? "●" : "·"}</text>
            {now && <text x={cx} y={cy + 32} textAnchor="middle" className="stamp">在这里</text>}
          </g>;
        })}
      </svg>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("today");
  const [planTab, setPlanTab] = useState<"daily" | "weekly">("daily");
  const [items, setItems] = useStoredState<Item[]>("decision-route-items", seedItems);
  const [records, setRecords] = useStoredState<RecordMap>("decision-route-records", { 1: 1, 2: 2 });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [time, setTime] = useState("20:00");
  const [days, setDays] = useState([1, 2, 3, 4, 5]);
  const [editing, setEditing] = useState<number | null>(null);
  const today = new Date();
  const jsDay = today.getDay() || 7;
  const todayItems = useMemo(() => items.filter(i => i.weekdays.includes(jsDay)).sort((a, b) => a.time.localeCompare(b.time)), [items, jsDay]);
  const next = todayItems.find(i => !records[i.id]);
  const doneCount = todayItems.filter(i => records[i.id]).length;

  function complete(id: number, level: number) { setRecords(r => ({ ...r, [id]: level })); }
  function toggleDay(day: number, id?: number) {
    if (id) setItems(all => all.map(i => i.id === id ? { ...i, weekdays: i.weekdays.includes(day) ? i.weekdays.filter(d => d !== day) : [...i.weekdays, day].sort() } : i));
    else setDays(ds => ds.includes(day) ? ds.filter(d => d !== day) : [...ds, day].sort());
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) setItems(all => all.map(i => i.id === editing ? { ...i, name: name.trim(), time, weekdays: days } : i));
    else setItems(all => [...all, { id: Date.now(), name: name.trim(), time, weekdays: days }]);
    setName(""); setTime("20:00"); setEditing(null);
  }
  function startEdit(item: Item) { setEditing(item.id); setName(item.name); setTime(item.time); setDays(item.weekdays); }
  function move(index: number, direction: -1 | 1) {
    const nextItems = [...items]; const target = index + direction;
    if (target < 0 || target >= nextItems.length) return;
    [nextItems[index], nextItems[target]] = [nextItems[target], nextItems[index]]; setItems(nextItems);
  }
  async function enableNotifications() { if ("Notification" in window) await Notification.requestPermission(); }

  return <main className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setView("today")}><span className="logo-mark">🐾</span><span>决策路线</span></button>
      <button className="date-chip" onClick={enableNotifications} title="开启提醒">🔔 {today.getMonth() + 1}月{today.getDate()}日 · 周{weekdayNames[jsDay - 1]}</button>
    </header>

    <section className="content">
      {view === "today" && <>
        <h1>今天要走的路</h1><p className="subtitle">{doneCount}个已打卡 · 还剩{todayItems.length - doneCount}站</p>
        <Trail items={todayItems} records={records} />
        {next ? <div className="next-card">
          <p className="hand">下一站 · 最低动作</p><h2>{next.name}</h2><p className="next-time">提醒时间 {next.time}</p>
          <div className="hesitate-row">{hesitation.map((label, index) => <button key={label} onClick={() => complete(next.id, index + 1)}>{label}</button>)}</div>
        </div> : <div className="complete-card"><span>✓</span><h2>今天的路线走完了</h2><p>把剩下的时间，还给你自己。</p></div>}
        <h3 className="section-title">今日路线</h3>
        <div className="stop-list">{todayItems.map(item => { const level = records[item.id]; const isNext = next?.id === item.id; return <div className={`stop-row ${!level && !isNext ? "dim" : ""}`} key={item.id}>
          <span className={`stop-dot ${level ? "done" : isNext ? "now" : "future"}`}>{level ? "✓" : isNext ? "●" : "·"}</span>
          <div><b>{item.name}</b><span>{item.time} · {level ? hesitation[level - 1] : isNext ? "进行中" : "未到时间"}</span></div>
        </div>})}</div>
      </>}

      {view === "review" && <>
        <h1>这周走过的路</h1><p className="subtitle">不是打分，只是看看路径的样子</p>
        <Trail items={items.slice(0, 4)} records={records} compact />
        <div className="review-card"><h2>🌿 放好明天的衣服</h2><span className="side-tag">最近较少经过的支路</span><p>没关系，路一直都在。要不要看看是提醒时间不太合适，还是这件事可以换个更轻的版本？</p><button className="gentle-btn" onClick={() => { setView("plan"); setPlanTab("weekly"); startEdit(items.find(i => i.name.includes("衣服")) || items[0]); }}>调整这一站</button></div>
        <div className="review-card positive"><h2>☕ 喝一杯水</h2><span className="side-tag">这周常常走到这里</span><p>这是你走得很稳的一条路，大部分时候都不需要额外推动自己。</p></div>
      </>}

      {view === "week" && <>
        <h1>{selectedDay ? `${selectedDay}日的路线` : "这一周的路"}</h1><p className="subtitle">{selectedDay ? "这是一段只读的历史路线" : "点每一天可以看当天的详细路线"}</p>
        {selectedDay ? <><button className="back-btn" onClick={() => setSelectedDay(null)}>← 返回一周</button><Trail items={items.slice(0, 4)} records={records} /><div className="readonly-note">历史记录仅供回望，不需要补交作业。</div></> : <>
          <div className="week-hero"><h2>已经走了 17 站</h2><p>这周的路，比想象中走得更远一点</p></div>
          {[0, 1, 2, 3, 4, 5, 6].map(offset => { const date = new Date(today); date.setDate(today.getDate() - offset); const count = Math.max(1, 4 - (offset % 3)); return <button className={`day-card ${offset === 0 ? "current" : ""}`} key={offset} onClick={() => setSelectedDay(date.getDate())}>
            <span className="day-badge"><b>{date.getDate()}</b><small>{offset === 0 ? "今天" : `周${weekdayNames[(date.getDay() || 7) - 1]}`}</small></span>
            <span className="day-dots">{[0, 1, 2, 3].map((d) => <i key={d} className={d < count ? `level l${(d + offset) % 3 + 1}` : "level empty"} />)}</span><span className="count">{count}/4 ›</span>
          </button>})}
        </>}
      </>}

      {view === "plan" && <>
        <h1>规划这条路</h1><p className="subtitle">{planTab === "daily" ? "状态好的时候，把决定先做完" : "给每一站，安排它出现的日子"}</p>
        <div className="tabs"><button className={planTab === "daily" ? "active" : ""} onClick={() => setPlanTab("daily")}>每日流程</button><button className={planTab === "weekly" ? "active" : ""} onClick={() => setPlanTab("weekly")}>周计划</button></div>
        <form className="form-card" onSubmit={submit}><p className="hand">{editing ? "调整这个站点" : "新增一个站点"}</p>
          <label>事项名称<input value={name} onChange={e => setName(e.target.value)} placeholder="比如“摊开瑜伽垫”" /></label>
          <label>提醒时间<input type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
          <fieldset><legend>出现在哪几天</legend><div className="weekdays">{weekdayNames.map((d, i) => <button type="button" className={days.includes(i + 1) ? "on" : ""} onClick={() => toggleDay(i + 1)} key={d}>{d}</button>)}</div></fieldset>
          <button className="add-btn" type="submit">＋ {editing ? "保存调整" : planTab === "daily" ? "加进今天的路线" : "加进周计划"}</button>
        </form>
        <h3 className="section-title">{planTab === "daily" ? "今天的站点" : "已安排的站点"}</h3>
        {planTab === "daily" ? <div className="form-card item-list">{items.map((item, index) => <div className="edit-row" key={item.id}><span className="move"><button onClick={() => move(index, -1)}>↑</button><button onClick={() => move(index, 1)}>↓</button></span><span className="item-copy"><b>{item.name}</b><small>{item.time}</small></span><button className="round-btn" onClick={() => startEdit(item)}>✎</button><button className="round-btn" aria-label={`删除${item.name}`} onClick={() => setItems(all => all.filter(i => i.id !== item.id))}>×</button></div>)}</div>
        : <div>{items.map(item => <div className="plan-card" key={item.id}><div><b>{item.name}</b><button onClick={() => startEdit(item)}>✎ 编辑</button><span>{item.time}</span></div><div className="weekdays">{weekdayNames.map((d, i) => <button className={item.weekdays.includes(i + 1) ? "on" : ""} onClick={() => toggleDay(i + 1, item.id)} key={d}>{d}</button>)}</div></div>)}</div>}
      </>}
    </section>

    <nav className="bottom-nav" aria-label="主导航">
      <button className={view === "today" ? "active" : ""} onClick={() => setView("today")}><span>⌂</span>今日</button>
      <button className={view === "review" ? "active" : ""} onClick={() => setView("review")}><span>⌁</span>复盘</button>
      <button className={view === "week" ? "active" : ""} onClick={() => setView("week")}><span>◌</span>一周</button>
      <button className={view === "plan" ? "active" : ""} onClick={() => setView("plan")}><span>✎</span>规划</button>
    </nav>
  </main>;
}
