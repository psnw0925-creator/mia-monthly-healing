/* 共用：讀取設定、計算截止時間與「目前開放報名的場次」、填入品牌與頁尾連結 */
(function () {
  const CFG = window.SITE_CONFIG;
  const TZ = "+08:00";
  const WEEK = "日一二三四五六";
  const DAY = 86400000;

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function normDate(v) {
    const m = String(v || "").trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    return m ? m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0") : "";
  }
  function normTime(v) {
    const m = String(v || "").trim().match(/^(\d{1,2}):(\d{2})/);
    return m ? m[1].padStart(2, "0") + ":" + m[2] : "";
  }
  const at = (date, time) => new Date(date + "T" + time + ":00" + TZ);
  // 以台灣時間顯示 12/26（六）
  function md(d) {
    const t = new Date(d.getTime() + 8 * 3600000);
    return (t.getUTCMonth() + 1) + "/" + t.getUTCDate() + "（" + WEEK[t.getUTCDay()] + "）";
  }

  function buildSession(raw, topic, index) {
    const s = Object.assign({ index, topic, questions: topic.questions.slice() }, {
      key: topic.key, date: normDate(raw && raw.date), start: normTime(raw && raw.start), end: normTime(raw && raw.end)
    });
    ["q1", "q2", "q3"].forEach((k, i) => { const q = raw && raw[k] && String(raw[k]).trim(); if (q) s.questions[i] = q; });
    if (s.date) {
      s.eventAt = at(s.date, s.start || "00:00");
      s.endAt = at(s.date, s.end || "23:59");
      s.voiceDeadline = new Date(at(s.date, "23:59").getTime() - 7 * DAY);   // 活動前一週
      s.regDeadline = new Date(at(s.date, "15:00").getTime() - 3 * DAY);     // 活動前三天 15:00
      s.dateText = md(s.eventAt);
      s.timeText = s.start ? s.start + (s.end ? "–" + s.end : "") : "時間公布中";
      s.voiceText = md(s.voiceDeadline);
      s.regText = md(s.regDeadline) + " 15:00";
    } else {
      s.dateText = "日期公布中"; s.timeText = "時間公布中"; s.voiceText = "活動前一週"; s.regText = "活動前三天 15:00";
    }
    return s;
  }

  function normalise(data) {
    const d = CFG.DEFAULTS;
    const settings = Object.assign({}, d.settings, (data && data.settings) || {});
    const rows = (data && Array.isArray(data.sessions) && data.sessions.length) ? data.sessions : d.sessions;
    const byKey = {};
    rows.forEach((r) => { if (r && r.key) byKey[String(r.key).trim()] = r; });
    const sessions = window.TOPICS.map((t, i) => buildSession(byKey[t.key], t, i));
    return { settings, sessions };
  }

  // 先用「上次讀到的設定」（或預設值）立刻畫出畫面，再到背景讀取試算表；有變動才更新畫面。
  const CACHE_KEY = "site-config-cache-v1";
  function loadData(onData) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { cached = null; }
    onData(normalise(cached), false);
    if (!CFG.APPS_SCRIPT_URL) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    fetch(CFG.APPS_SCRIPT_URL + "?action=config", { signal: ctrl.signal })
      .then((res) => res.json())
      .then((json) => {
        const text = JSON.stringify(json);
        try { localStorage.setItem(CACHE_KEY, text); } catch (e) { /* 瀏覽器不允許儲存時略過 */ }
        if (text !== JSON.stringify(cached)) onData(normalise(json), true);
      })
      .catch((e) => console.warn("讀不到試算表設定，先使用目前內容", e))
      .finally(() => clearTimeout(timer));
  }

  // 目前開放報名的場次：依順序第一個「還沒結束」的場次。一次只開放這一場。
  function openSession(sessions, now) {
    return sessions.find((s) => !s.date || now < s.endAt) || null;
  }
  // 某一場還沒開放時，要等哪一場結束
  function waitFor(sessions, s) {
    const prev = sessions[s.index - 1];
    if (!prev) return "";
    if (prev.index === 0) return ((prev.date ? prev.dateText.replace(/（.）$/, "") + " " : "") + "首場").trim();
    return prev.topic.short + "場";
  }

  function fillCommon(data) {
    const st = data.settings;
    document.querySelectorAll("[data-brand]").forEach((el) => { el.textContent = st.brand; });
    const links = [["mia", "Mia 預約網站"], ["line", "官方 LINE"], ["ig", "Instagram"], ["podcast", "Podcast"]];
    const box = document.getElementById("footLinks");
    if (box) {
      box.innerHTML = links.filter(([k]) => st[k]).map(([k, label]) =>
        '<a href="' + esc(st[k]) + '" target="_blank" rel="noopener">' + esc(label) + "</a>").join("");
    }
    document.querySelectorAll("[data-camera]").forEach((el) => { el.textContent = st.cameraRule; });
  }

  window.SITE = { esc, loadData, openSession, waitFor, fillCommon };
})();
