const pages = [
  { id: "HOME", label: "Home" },
  { id: "PLAN", label: "Plan" },
  { id: "MAP", label: "Map" },
  { id: "COMMS", label: "Comms" },
  { id: "GSX", label: "GSX" },
  { id: "AIRPORT", label: "Airport" },
  { id: "CAREER", label: "Career" },
  { id: "FLIGHT", label: "Flight" },
  { id: "CHECKLIST", label: "Checklist" },
  { id: "LANDING", label: "Landing" },
  { id: "HISTORY", label: "History" },
  { id: "REPLAY", label: "Replay" },
  { id: "STATUS", label: "Status" },
  { id: "PA", label: "PA" },
  { id: "SETTINGS", label: "Settings" }
];

const sample = {
  airline: "Default TTS",
  flightNo: "FLT 001",
  dep: "ZSHC",
  arr: "ZSPD",
  cruise: "AUTO",
  aircraft: "A320-200",
  phase: "Cruise",
  route: "ZSHC DCT PIMOL DCT ZSPD",
  fuel: "3,850 kg",
  payload: "14,200 kg",
  weather: "METAR ZSHC 281030Z 18008KT 9999 FEW040 12/04 Q1018",
  waypoints: ["ZSHC", "PIMOL", "ZSPD"],
  freqs: { ground: "121.70", tower: "119.15", approach: "124.35", groundCrew: "131.05" },
  transponder: "4321"
};

const defaultLights = ["Nav", "Strobe", "Beacon", "Landing", "Logo", "Wing", "Cabin Left", "Cabin Right"];
const defaultPa = [
  "Boarding Notice", "Welcome Aboard", "Boarding Music", "Boarding Complete",
  "Departure Delayed", "Armed Doors", "Pre Safety Briefing", "Safety Briefing",
  "Taxi", "Before Takeoff Check"
];
const defaultChecklist = [
  { group: "Before Start", items: [{ text: "Brakes set", done: false }, { text: "Doors closed", done: false }, { text: "Parking brake on", done: false }, { text: "Checklist complete", done: false }] },
  { group: "Before Takeoff", items: [{ text: "Flaps set", done: false }, { text: "Trim set", done: false }, { text: "Spoilers armed", done: false }, { text: "Takeoff briefing done", done: false }] },
  { group: "Approach", items: [{ text: "Gear down", done: false }, { text: "Flaps approach", done: false }, { text: "Landing checklist", done: false }, { text: "Stabilized approach", done: false }] }
];
const defaultTelemetry = { gs: 432, ias: 284, tas: 296, alt: 31000, agl: 30520, hdg: 086, vs: 120 };

const persisted = loadDemoState();
const state = {
  active: "HOME",
  connected: false,
  compact: false,
  onTop: false,
  lights: persisted.lights,
  settings: persisted.settings,
  pa: persisted.pa,
  checklist: persisted.checklist,
  history: persisted.history,
  telemetry: persisted.telemetry,
  logs: persisted.logs,
  career: persisted.career,
  replay: persisted.replay
};

const tabstrip = document.getElementById("tabstrip");
const content = document.getElementById("content");

function loadDemoState() {
  const defaultHistory = [{ date: "2026-11-28", route: `${sample.dep} → ${sample.arr}`, aircraft: sample.aircraft, score: "--" }];
  const defaultCareer = { flights: 1, hours: 2.4, rank: "First Officer", pay: 0, license: "Type rating, multi-engine", roster: ["Demo rotation ZSHC → ZSPD"] };
  const defaultReplay = { recording: false, frames: [], duration: "00:00" };
  try {
    const saved = JSON.parse(localStorage.getItem("skydeck-efb-demo") || "{}");
    return {
      lights: Array.isArray(saved.lights) ? saved.lights : Object.fromEntries(defaultLights.map(n => [n, n === "Nav"])),
      settings: saved.settings || { language: "中文", unit: "Metric", autopilot: "Off", compact: false, raas: true, replay: false, sound: true, theme: "Cockpit Dark" },
      pa: Array.isArray(saved.pa) ? saved.pa : defaultPa.map((name, i) => ({ name, auto: i < 5, chime: false, music: false, playing: false })),
      checklist: Array.isArray(saved.checklist) ? saved.checklist : structuredClone(defaultChecklist),
      history: Array.isArray(saved.history) ? saved.history : defaultHistory,
      telemetry: saved.telemetry || { ...defaultTelemetry },
      logs: Array.isArray(saved.logs) ? saved.logs : ["Local demo session ready."],
      career: saved.career || defaultCareer,
      replay: saved.replay || defaultReplay
    };
  } catch {
    return {
      lights: Object.fromEntries(defaultLights.map(n => [n, n === "Nav"])),
      settings: { language: "中文", unit: "Metric", autopilot: "Off", compact: false, raas: true, replay: false, sound: true, theme: "Cockpit Dark" },
      pa: defaultPa.map((name, i) => ({ name, auto: i < 5, chime: false, music: false, playing: false })),
      checklist: structuredClone(defaultChecklist),
      history: defaultHistory,
      telemetry: { ...defaultTelemetry },
      logs: ["Local demo session ready."],
      career: defaultCareer,
      replay: defaultReplay
    };
  }
}

function saveDemoState() {
  localStorage.setItem("skydeck-efb-demo", JSON.stringify({
    lights: state.lights, settings: state.settings, pa: state.pa, checklist: state.checklist,
    history: state.history, telemetry: state.telemetry, logs: state.logs, career: state.career, replay: state.replay
  }));
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function card(title, body) { return `<section class="card"><h2>${escapeHtml(title)}</h2>${body}</section>`; }
function nowTime() { return new Date().toLocaleTimeString("zh-CN", { hour12: false }); }
function addLog(message) { state.logs.unshift(`${nowTime()} — ${message}`); state.logs = state.logs.slice(0, 40); saveDemoState(); }

function checklistProgress() {
  const total = state.checklist.flatMap(g => g.items).length;
  const done = state.checklist.flatMap(g => g.items).filter(i => i.done).length;
  return { total, done, pct: total ? Math.round(done / total * 100) : 0 };
}

function homePage() {
  const phases = ["Ready", "Taxi Out", "Takeoff", "Climb", "Cruise", "Descent", "Approach", "Landing", "Taxi In", "Parked"];
  const activeIndex = phases.indexOf(sample.phase);
  const lightRows = Object.entries(state.lights).map(([name, on]) => `
    <div class="light-row"><span>${escapeHtml(name)}</span><button class="switch ${on ? "on" : ""}" data-light="${escapeHtml(name)}" aria-label="${escapeHtml(name)}"></button></div>`).join("");
  const progress = checklistProgress();

  return `
    <div class="page-grid">
      <div class="panel-row">
        ${card("Flight Information", `
          <div class="kv">
            <span>Airline</span><div>${escapeHtml(sample.airline)}</div>
            <span>Flight No</span><div>${escapeHtml(sample.flightNo)}</div>
            <span>Departure</span><div>${escapeHtml(sample.dep)}</div>
            <span>Arrival</span><div>${escapeHtml(sample.arr)}</div>
            <span>Aircraft</span><div>${escapeHtml(sample.aircraft)}</div>
            <span>Cruise FL</span><div>${escapeHtml(sample.cruise)}</div>
            <span>Local Time</span><div id="local-clock">${nowTime()}</div>
          </div>
          <div class="phase-track">${phases.map((p, i) => `<span class="phase ${i === activeIndex ? "active" : ""}">${escapeHtml(p)}</span>`).join("")}</div>
          <div class="mini-progress"><span>Checklist ${progress.done}/${progress.total}</span><div class="bar"><i style="width:${progress.pct}%"></i></div></div>`)}
        ${card("Lights", `<div class="lights">${lightRows}</div>`)}
      </div>
      <div class="panel-row">
        ${card("Current PA", `
          <div class="kv">
            <span>Current PA</span><div>${state.pa.find(p => p.playing)?.name || "Nothing Selected"}</div>
            <span>Sound</span><div>${state.settings.sound ? "On" : "Off"}</div>
          </div>
          <p class="note">客舱广播可按飞行阶段自动触发，也可在 PA 页面手动播放。接入模拟器后读取实时航班信息。</p>`)}
        ${card("Status", `
          <div class="kv">
            <span>Simulator</span><div>${state.connected ? "Connected" : "Not connected"}</div>
            <span>Flight Phase</span><div>${escapeHtml(sample.phase)}</div>
            <span>Route</span><div>${escapeHtml(sample.route)}</div>
            <span>RAAS</span><div>${state.settings.raas ? "Enabled" : "Disabled"}</div>
            <span>Transponder</span><div>${escapeHtml(sample.transponder)}</div>
          </div>`)}
        ${card("Recent Log", `<div class="log-list">${state.logs.slice(0, 5).map(l => `<div class="log-line">${escapeHtml(l)}</div>`).join("")}</div>`)}
      </div>
    </div>`;
}

function planPage() {
  const waypointRows = sample.waypoints.map((wp, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(wp)}</td><td>${i === 0 ? "Departure" : i === sample.waypoints.length - 1 ? "Arrival" : "Waypoint"}</td></tr>`).join("");
  return `
    <div class="page-grid">
      ${card("Flight Plan", `
        <table class="table"><tbody>
          <tr><th>Departure</th><td>${escapeHtml(sample.dep)}</td></tr>
          <tr><th>Arrival</th><td>${escapeHtml(sample.arr)}</td></tr>
          <tr><th>Route</th><td>${escapeHtml(sample.route)}</td></tr>
          <tr><th>Fuel</th><td>${escapeHtml(sample.fuel)}</td></tr>
          <tr><th>Payload</th><td>${escapeHtml(sample.payload)}</td></tr>
        </tbody></table>
        <p class="note">SimBrief OFP 导入、备降场、导航日志和载重平衡表在后续接入。</p>`)}
      ${card("Route Waypoints", `<table class="table"><thead><tr><th>#</th><th>Waypoint</th><th>Role</th></tr></thead><tbody>${waypointRows}</tbody></table>`)}
      ${card("Load Summary", `
        <div class="kv">
          <span>Aircraft</span><div>${escapeHtml(sample.aircraft)}</div>
          <span>Fuel</span><div>${escapeHtml(sample.fuel)}</div>
          <span>Payload</span><div>${escapeHtml(sample.payload)}</div>
          <span>Weather</span><div>${escapeHtml(sample.weather)}</div>
        </div>`)}
    </div>`;
}

function mapPage() {
  const track = sample.waypoints.map((wp, i) => `<span class="map-node">${escapeHtml(wp)}</span>${i < sample.waypoints.length - 1 ? "<span class='map-link'>→</span>" : ""}`).join("");
  return card("Live Map", `
    <div class="map-board">${track}</div>
    <p class="note">当前为航点轨迹演示；后续接入底图、航路、已飞航迹、离场/进场程序和周边交通。</p>`);
}

function genericPage(title, rows, note) {
  return card(title, `<div class="panel-row"><table class="table"><tbody>${rows.map(r => `<tr><th>${escapeHtml(r[0])}</th><td>${escapeHtml(r[1])}</td></tr>`).join("")}</tbody></table><p class="note">${escapeHtml(note)}</p></div>`);
}

function checklistPage() {
  const progress = checklistProgress();
  const groups = state.checklist.map((group, gi) => `
    <div class="check-group">
      <h3>${escapeHtml(group.group)}</h3>
      ${group.items.map((item, ii) => `<label class="check-row"><input type="checkbox" data-check-group="${gi}" data-check-item="${ii}" ${item.done ? "checked" : ""} /><span>${escapeHtml(item.text)}</span></label>`).join("")}
    </div>`).join("");
  return card("Checklist", `<div class="mini-progress"><span>${progress.done}/${progress.total} · ${progress.pct}%</span><div class="bar"><i style="width:${progress.pct}%"></i></div></div><div class="panel-row">${groups}</div><p class="note">勾选状态保存在本地；后续可读取模拟器参数自动勾选并发出提醒。</p>`);
}

function decodeMetar(text) {
  const wind = text.match(/(\d{3})(\d{2})KT/)?.slice(1).join("° ") + " KT" || "Wind unavailable";
  const vis = text.match(/(\d{4})/)?.[1] || "Visibility unavailable";
  const temp = text.match(/(\d{2})\/(\d{2})/)?.[0] || "Temperature unavailable";
  const qnh = text.match(/Q(\d{4})/)?.[0] || "QNH unavailable";
  return { wind, vis, temp, qnh };
}

function landingPage() {
  const score = Math.max(72, Math.round(96 - (state.replay.frames.length % 18)));
  return card("Landing Review", `
    <div class="kv">
      <span>Vertical Speed</span><div>-- fpm (reserved)</div>
      <span>Load Factor</span><div>-- G (reserved)</div>
      <span>Touchdown Point</span><div>-- (reserved)</div>
      <span>Centerline Deviation</span><div>-- (reserved)</div>
      <span>Demo Score</span><div><span class="badge ok">${score}</span></div>
    </div>
    <p class="note">真实着陆分析需要模拟器在接地瞬间输出垂直速度、姿态、速度和中心线偏离；当前分数仅为演示。</p>`);
}

function commsPage() {
  return card("Comms", `
    <div class="kv">
      <span>Ground Frequency</span><div>${escapeHtml(sample.freqs.ground)}</div>
      <span>Tower Frequency</span><div>${escapeHtml(sample.freqs.tower)}</div>
      <span>Approach Frequency</span><div>${escapeHtml(sample.freqs.approach)}</div>
      <span>Ground Crew</span><div>${escapeHtml(sample.freqs.groundCrew)}</div>
      <span>Transponder</span><div>${escapeHtml(sample.transponder)}</div>
    </div>
    <table class="table"><tbody>
      <tr><th>ATC</th><td>放行、滑行、起飞、离场、进近与着陆请求菜单预留</td></tr>
      <tr><th>CPDLC</th><td>数据链放行与报文预留</td></tr>
      <tr><th>Ground Crew</th><td>推出、发动机启动、地面电源交接通讯预留</td></tr>
      <tr><th>Interphone</th><td>客舱与驾驶舱通讯记录预留</td></tr>
    </tbody></table>
    <div class="action-row">
      <button class="ghost small" data-msg="Request ATC clearance demo.">Request Clearance</button>
      <button class="ghost small" data-msg="Request ground crew pushback demo.">Request Pushback</button>
      <button class="ghost small" data-msg="Radio frequency display demo.">Radio Panel</button>
    </div>
    <p class="note">通讯对接 ATC、CPDLC 和地面机组消息后，频率与报文可自动联动。</p>`);
}

function gsxPage() {
  return card("GSX Services", `
    <div class="service-grid">
      ${["Boarding", "Refuel", "Baggage", "Pushback", "Catering", "Deice"].map(s => `<div class="service-card"><h3>${escapeHtml(s)}</h3><p>本地演示服务入口</p><button class="ghost small" data-gsx="${escapeHtml(s)}">Open</button></div>`).join("")}
    </div>
    <p class="note">GSX 接口需要真实服务端配合；当前按钮只写入日志并保留后续对接位。</p>`);
}

function airportPage() {
  const m = decodeMetar(sample.weather);
  return card("Airport Information", `
    <div class="kv">
      <span>Departure</span><div>${escapeHtml(sample.dep)}</div>
      <span>Arrival</span><div>${escapeHtml(sample.arr)}</div>
      <span>Wind</span><div>${escapeHtml(m.wind)}</div>
      <span>Visibility</span><div>${escapeHtml(m.vis)}</div>
      <span>Temperature / Dew</span><div>${escapeHtml(m.temp)}</div>
      <span>QNH</span><div>${escapeHtml(m.qnh)}</div>
      <span>Runway Data</span><div>跑道长度、方向、ILS 频率预留</div>
      <span>Charts</span><div>离线航图查看器预留位</div>
    </div>`);
}

function careerPage() {
  const c = state.career;
  return card("Career", `
    <div class="kv">
      <span>Rank</span><div>${escapeHtml(c.rank)}</div>
      <span>Flights</span><div>${c.flights}</div>
      <span>Flight Hours</span><div>${c.hours} h</div>
      <span>License</span><div>${escapeHtml(c.license)}</div>
      <span>Pay Balance</span><div>${c.pay}</div>
    </div>
    <table class="table"><thead><tr><th>Roster Entry</th></tr></thead><tbody>${c.roster.map(r => `<tr><td>${escapeHtml(r)}</td></tr>`).join("")}</tbody></table>
    <p class="note">生涯排班、执照、薪资和晋升后续可本地存档或同步云端账号。</p>`);
}

function flightPage() {
  return card("Flight Monitoring", `
    <table class="table"><tbody>
      <tr><th>Profiles</th><td>高度 / 速度剖面预留位</td></tr>
      <tr><th>Checklist</th><td>跳转检查单页面</td></tr>
      <tr><th>Scoring</th><td>阶段处理、稳定性、进近和着陆评分预留</td></tr>
      <tr><th>Replay</th><td>飞行录制、回放与着陆录像预留</td></tr>
    </tbody></table>
    <div class="action-row"><button class="ghost small" data-goto="CHECKLIST">Open Checklist</button><button class="ghost small" data-goto="LANDING">Open Landing Review</button></div>`);
}

function historyPage() {
  return card("History", `<table class="table"><thead><tr><th>Date</th><th>Route</th><th>Aircraft</th><th>Score</th></tr></thead><tbody>${state.history.map(h => `<tr><td>${escapeHtml(h.date)}</td><td>${escapeHtml(h.route)}</td><td>${escapeHtml(h.aircraft)}</td><td><span class="badge ok">${escapeHtml(h.score)}</span></td></tr>`).join("")}</tbody></table>`);
}

function replayPage() {
  const r = state.replay;
  return card("Flight Replay", `
    <div class="kv">
      <span>Recording</span><div>${r.recording ? "Active" : "Stopped"}</div>
      <span>Saved Frames</span><div>${r.frames.length}</div>
      <span>Demo Duration</span><div>${r.duration}</div>
    </div>
    <div class="action-row">
      <button class="ghost small" data-replay="record">${r.recording ? "Stop Recording" : "Start Recording"}</button>
      <button class="ghost small" data-replay="clear">Clear Demo Frames</button>
    </div>
    <p class="note">回放录制在浏览器内保存演示帧；真实录像、轨迹回放和时间轴控制需后续接入媒体或模拟器数据流。</p>`);
}

function statusPage() {
  const t = state.telemetry;
  return card("Status", `
    <div class="kv">
      <span>Connection</span><div>${state.connected ? "Connected" : "Not connected"}</div>
      <span>Data Source</span><div>Simulator telemetry (reserved)</div>
      <span>Flight Phase</span><div>${escapeHtml(sample.phase)}</div>
      <span>RAAS</span><div>${state.settings.raas ? "Enabled" : "Disabled"}</div>
      <span>Last Sync</span><div>${state.connected ? nowTime() : "--"}</div>
    </div>
    <table class="table"><tbody>
      <tr><th>GS</th><td>${t.gs} kt</td></tr><tr><th>IAS</th><td>${t.ias} kt</td></tr><tr><th>TAS</th><td>${t.tas} kt</td></tr>
      <tr><th>ALT</th><td>${t.alt} ft</td></tr><tr><th>AGL</th><td>${t.agl} ft</td></tr><tr><th>HDG</th><td>${String(t.hdg).padStart(3, "0")}°</td></tr><tr><th>V/S</th><td>${t.vs} fpm</td></tr>
    </tbody></table>
    <div class="log-list">${state.logs.slice(0, 10).map(l => `<div class="log-line">${escapeHtml(l)}</div>`).join("")}</div>`);
}

function settingsPage() {
  const s = state.settings;
  return card("Settings", `
    <div class="settings-grid">
      <label class="setting-row"><span>Interface Language</span><select data-setting="language"><option ${s.language === "中文" ? "selected" : ""}>中文</option><option ${s.language === "English" ? "selected" : ""}>English</option><option ${s.language === "日本語" ? "selected" : ""}>日本語</option></select></label>
      <label class="setting-row"><span>Units</span><select data-setting="unit"><option ${s.unit === "Metric" ? "selected" : ""}>Metric</option><option ${s.unit === "Imperial" ? "selected" : ""}>Imperial</option></select></label>
      <label class="setting-row"><span>Autopilot Status</span><select data-setting="autopilot"><option ${s.autopilot === "Off" ? "selected" : ""}>Off</option><option ${s.autopilot === "Armed" ? "selected" : ""}>Armed</option><option ${s.autopilot === "Active" ? "selected" : ""}>Active</option></select></label>
      <label class="setting-row"><span>RAAS Alerts</span><input type="checkbox" data-setting="raas" ${s.raas ? "checked" : ""} /></label>
      <label class="setting-row"><span>Flight Replay</span><input type="checkbox" data-setting="replay" ${s.replay ? "checked" : ""} /></label>
      <label class="setting-row"><span>Sound / Chime</span><input type="checkbox" data-setting="sound" ${s.sound ? "checked" : ""} /></label>
      <label class="setting-row"><span>Compact Window</span><input type="checkbox" data-setting="compact" ${s.compact ? "checked" : ""} /></label>
      <label class="setting-row"><span>Theme</span><select data-setting="theme"><option ${s.theme === "Cockpit Dark" ? "selected" : ""}>Cockpit Dark</option><option ${s.theme === "Night Panel" ? "selected" : ""}>Night Panel</option></select></label>
    </div>
    <div class="action-row"><button class="ghost small" data-test-pa="1">Test PA Sound</button><button class="ghost small" data-test-pa="0">Clear Test Message</button></div>
    <p class="note">演示设置保存在浏览器本地；后续可扩展语音包、地图图层、模拟器连接参数和账号云同步。</p>`);
}

function paPage() {
  const rows = state.pa.map((item, i) => `
    <tr><td>${escapeHtml(item.name)}</td>
    <td><button class="mini-toggle ${item.auto ? "on" : ""}" data-pa="auto" data-index="${i}">${item.auto ? "Auto" : "Manual"}</button></td>
    <td><button class="mini-toggle ${item.chime ? "on" : ""}" data-pa="chime" data-index="${i}">Chime</button></td>
    <td><button class="mini-toggle ${item.music ? "on" : ""}" data-pa="music" data-index="${i}">Music</button></td>
    <td><button class="ghost small" data-pa="play" data-index="${i}">${item.playing ? "Stop" : "Play"}</button></td></tr>`).join("");
  return card("PA Control", `<table class="table"><thead><tr><th>Announcement</th><th>Trigger</th><th>Chime</th><th>Music</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table><p class="note">PA 后续支持航司录音包、系统 TTS、自动阶段触发、提示音和背景音乐；当前为本地演示交互。</p>`);
}

const pageRenderers = {
  HOME: homePage, PLAN: planPage, MAP: mapPage, COMMS: commsPage, GSX: gsxPage, AIRPORT: airportPage,
  CAREER: careerPage, FLIGHT: flightPage, CHECKLIST: checklistPage, LANDING: landingPage, HISTORY: historyPage,
  REPLAY: replayPage, STATUS: statusPage, PA: paPage, SETTINGS: settingsPage
};

function renderReadouts() {
  const t = state.telemetry;
  const map = { gs: `${t.gs}`, ias: `${t.ias}`, tas: `${t.tas}`, alt: `${t.alt}`, agl: `${t.agl}`, hdg: `${String(t.hdg).padStart(3, "0")}`, vs: `${t.vs}` };
  Object.entries(map).forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.textContent = value; });
}

function render() {
  renderTabs();
  renderReadouts();
  content.innerHTML = pageRenderers[state.active] ? pageRenderers[state.active]() : card("Empty", "No page selected.");
  bindDynamicControls();
}

function renderTabs() {
  tabstrip.innerHTML = "";
  pages.forEach(page => {
    const btn = document.createElement("button");
    btn.className = "tab" + (state.active === page.id ? " active" : "");
    btn.textContent = page.label;
    btn.onclick = () => { state.active = page.id; render(); };
    tabstrip.appendChild(btn);
  });
}

function bindDynamicControls() {
  document.querySelectorAll("[data-light]").forEach(btn => btn.onclick = () => { state.lights[btn.dataset.light] = !state.lights[btn.dataset.light]; saveDemoState(); render(); });
  document.querySelectorAll("[data-pa]").forEach(btn => btn.onclick = () => {
    const index = Number(btn.dataset.index); const action = btn.dataset.pa; const item = state.pa[index];
    if (action === "play") state.pa.forEach((p, i) => { p.playing = i === index; }); else item[action] = !item[action];
    addLog(`PA ${item.name} ${action === "play" ? (item.playing ? "started" : "stopped") : action + " toggled"}`);
    saveDemoState(); render();
  });
  document.querySelectorAll("[data-check-group]").forEach(input => input.onchange = () => {
    const gi = Number(input.dataset.checkGroup); const ii = Number(input.dataset.checkItem); const item = state.checklist[gi].items[ii];
    item.done = input.checked; addLog(`Checklist ${state.checklist[gi].group}: ${item.text} ${item.done ? "checked" : "unchecked"}`); saveDemoState(); render();
  });
  document.querySelectorAll("[data-setting]").forEach(input => input.onchange = () => {
    const key = input.dataset.setting; state.settings[key] = input.type === "checkbox" ? input.checked : input.value;
    if (key === "compact") { state.compact = Boolean(state.settings.compact); document.getElementById("app").classList.toggle("compact", state.compact); }
    saveDemoState();
  });
  document.querySelectorAll("[data-msg]").forEach(btn => btn.onclick = () => { addLog(btn.dataset.msg); render(); });
  document.querySelectorAll("[data-gsx]").forEach(btn => btn.onclick = () => { addLog(`GSX ${btn.dataset.gsx} demo service opened.`); render(); });
  document.querySelectorAll("[data-goto]").forEach(btn => btn.onclick = () => { state.active = btn.dataset.goto; render(); });
  document.querySelectorAll("[data-replay]").forEach(btn => btn.onclick = () => {
    if (btn.dataset.replay === "record") { state.replay.recording = !state.replay.recording; if (!state.replay.recording) state.replay.duration = "00:12"; }
    if (btn.dataset.replay === "clear") { state.replay.frames = []; state.replay.duration = "00:00"; }
    addLog(`Replay ${btn.dataset.replay}: ${state.replay.recording ? "active" : "stopped"}`); saveDemoState(); render();
  });
  document.querySelectorAll("[data-test-pa]").forEach(btn => btn.onclick = () => { addLog(btn.dataset.testPa === "1" ? "Test PA chime broadcast triggered." : "Test PA message cleared."); render(); });
}

document.getElementById("start-stop").onclick = e => {
  state.connected = !state.connected; e.target.textContent = state.connected ? "Stop" : "Start"; e.target.classList.toggle("primary", state.connected === false);
  addLog(state.connected ? "Simulator demo connection started." : "Simulator demo connection stopped."); saveDemoState(); render();
};
document.getElementById("submit-flight").onclick = () => {
  const record = { date: new Date().toISOString().slice(0, 10), route: `${sample.dep} → ${sample.arr}`, aircraft: sample.aircraft, score: "88" };
  state.history.unshift(record); state.career.flights += 1; state.career.hours = Math.round((state.career.hours + 2.4) * 10) / 10;
  addLog("Flight submitted and saved to history."); saveDemoState(); alert("Demo: flight submitted and saved to history."); render();
};
document.getElementById("apply").onclick = () => { saveDemoState(); alert("Settings and PA changes saved (local demo)."); };
document.getElementById("always-on-top").onchange = e => { state.onTop = e.target.checked; saveDemoState(); };
document.querySelectorAll("[data-action]").forEach(btn => btn.onclick = () => {
  const action = btn.dataset.action;
  if (action === "settings") state.active = "SETTINGS";
  if (action === "compact") state.compact = !state.compact;
  if (action === "minimize") alert("Demo minimize: window minimize reserved.");
  if (action === "close") alert("Demo close: close handler reserved.");
  saveDemoState(); render();
});

setInterval(() => {
  const t = state.telemetry;
  t.gs = Math.max(380, Math.min(460, t.gs + Math.round((Math.random() - .5) * 8)));
  t.ias = Math.max(270, Math.min(300, t.ias + Math.round((Math.random() - .5) * 6)));
  t.tas = t.ias + 12; t.alt = Math.max(30600, Math.min(31400, t.alt + Math.round((Math.random() - .5) * 40))); t.agl = t.alt - 480;
  const clock = document.getElementById("local-clock"); if (clock) clock.textContent = nowTime();
  renderReadouts();
}, 1000);

render();
