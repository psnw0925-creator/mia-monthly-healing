/* 首頁：下一場卡片、2026 首場＋2027 年度主題切換、開放狀態 */
(function () {
  "use strict";
  const { esc, loadData, openSession, waitFor, fillCommon } = window.SITE;
  let data = null, open = null, sel = 0;

  const groupFirst = document.getElementById("monthsFirst");
  const groupYear = document.getElementById("monthsYear");
  const panel = document.getElementById("topicPanel");
  const nextCard = document.querySelector("#nextCard .inner");

  function btn(s) {
    return '<button type="button" class="month" data-i="' + s.index + '" aria-pressed="' + (s.index === sel) + '">' +
      '<span class="m">' + esc(s.index === 0 ? "12 月" : s.topic.short) + '</span><span class="t">' + esc(s.topic.tag) + "</span></button>";
  }

  function renderButtons() {
    groupFirst.innerHTML = btn(data.sessions[0]);
    groupYear.innerHTML = data.sessions.slice(1).map(btn).join("");
    const firstState = document.getElementById("firstState");
    const ended = open !== data.sessions[0];
    firstState.textContent = ended ? "已結束" : "報名中";
    firstState.className = "chip " + (ended ? "" : "peach");
  }

  function renderTopic() {
    const s = data.sessions[sel], t = s.topic;
    const li = (arr) => arr.map((b) => "<li>" + esc(b) + "</li>").join("");
    const now = new Date();
    let action;
    if (s.date && now >= s.endAt) {
      action = '<span class="pill-off">這一場已經結束了，可以到 Podcast 收聽</span>';
    } else if (s === open) {
      action = '<a class="btn sm" href="signup.html">報名這一場 →</a>';
    } else {
      const line = data.settings.line;
      action = '<div class="locked"><span class="pill-off">' + esc(waitFor(data.sessions, s)) + "結束後開放報名</span>" +
        (line ? '<a class="btn sm ghost" href="' + esc(line) + '" target="_blank" rel="noopener">加入官方 LINE，開放時通知你</a>' : "") + "</div>";
    }
    panel.innerHTML =
      '<p class="serif" style="color:var(--soft);font-size:15px;letter-spacing:.2em">— ' + esc(t.label) + "｜" + esc(t.ord) + " —</p>" +
      "<h3>" + esc(t.title) + "</h3>" +
      '<p><span class="tag">' + esc(t.tag) + "</span></p>" +
      '<div class="row"><p>' + esc(t.situation) + '</p><p class="quote">「' + esc(t.quote) + "」</p></div>" +
      '<div class="grid g2 beliefs">' +
      '<div class="belief"><span class="chip">這次一起放下</span><ul>' + li(t.release) + "</ul></div>" +
      '<div class="belief sage"><span class="chip">這次一起建立</span><ul>' + li(t.adopt) + "</ul></div></div>" +
      '<div class="topic-foot"><span>日期｜' + esc(s.dateText) + "　時間｜" + esc(s.timeText) + "　報名截止｜" + esc(s.regText) + "</span>" + action + "</div>";
  }

  function renderNext() {
    if (!open) {
      nextCard.innerHTML = '<p class="next-label">— 這個年度的場次 —</p><h2 class="next-title">全部都結束了</h2>' +
        '<p style="color:var(--soft)">謝謝每一位參加的你。錯過的場次可以到 Podcast 收聽，新的活動會在 IG 與官方 LINE 公布。</p>';
      return;
    }
    const t = open.topic;
    nextCard.innerHTML =
      '<p class="next-label">— 下一場｜' + esc(t.label) + " " + esc(t.ord) + " —</p>" +
      '<h2 class="next-title">' + esc(t.title) + "</h2>" +
      '<div class="facts">' +
      "<div><span>日期</span><b>" + esc(open.dateText) + "</b></div>" +
      "<div><span>時間</span><b>" + esc(open.timeText) + "</b></div>" +
      "<div><span>形式</span><b>Zoom 線上會議室</b></div>" +
      "<div><span>心聲整理截止</span><b>" + esc(open.voiceText) + "</b></div>" +
      "<div><span>報名截止</span><b>" + esc(open.regText) + "</b></div></div>" +
      '<p class="quote" style="font-size:15px;margin-bottom:16px">「' + esc(t.quote) + "」</p>" +
      '<a href="#topics" data-pick="' + open.index + '" style="display:inline-flex;align-items:center;min-height:44px;font-weight:700">看這一場在聊什麼 →</a>';
  }

  function pick(i) {
    sel = i;
    document.querySelectorAll(".month").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === i)));
    renderTopic();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".month"); if (b) { pick(+b.dataset.i); return; }
    const a = e.target.closest("[data-pick]"); if (a) pick(+a.dataset.pick);
  });

  let userPicked = false;
  document.addEventListener("click", (e) => { if (e.target.closest(".month")) userPicked = true; });

  const onData = (d) => {
    data = d;
    fillCommon(d);
    open = openSession(d.sessions, new Date());
    if (!userPicked) sel = open ? open.index : 0;
    renderButtons(); renderTopic(); renderNext();
  };
  // 相容舊版 app.js（回傳 Promise 的版本），避免檔案新舊混用時畫面停在「載入中」
  const ret = loadData(onData);
  if (ret && typeof ret.then === "function") ret.then((d) => onData(d, true));
})();
