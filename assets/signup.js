/* 報名頁：只顯示「目前開放報名」的那一場，題目、參與意願切換、送出到 Google 試算表 */
{
  const { esc, loadData, openSession, fillCommon } = window.SITE;
  const CFG = window.SITE_CONFIG;
  const $ = (id) => document.getElementById(id);
  const VOICE = "當天無法參與，想先留下心聲";
  let cur = null;

  const form = $("form"), qBox = $("questions"), err = $("errorBox");
  const attValue = () => { const r = form.querySelector('input[name="att"]:checked'); return r ? r.value : ""; };

  function renderCurrent() {
    const t = cur.topic;
    $("curLabel").textContent = t.label + "｜" + t.ord;
    $("curTitle").textContent = t.title;
    $("curDate").innerHTML = '<span class="nw">' + esc(cur.dateText) + "</span>" + (cur.date ? '　<span class="nw">' + esc(cur.timeText) + "</span>" : "");
    $("regTip").textContent = cur.regText;
    qBox.innerHTML = cur.questions.map((q, i) =>
      '<label class="field"><span><span class="qn">Q' + (i + 1) + "</span>" + esc(q) +
      ' <span class="hint">' + (i === 0 ? "（必填）" : "（選填）") + "</span></span>" +
      '<textarea class="input" id="q' + i + '" rows="3" maxlength="2000" placeholder="把你想說的話寫在這裡，沒有標準答案……"' + (i === 0 ? " required" : "") + "></textarea></label>").join("");
    renderDeadlines();
  }

  function renderDeadlines() {
    const now = new Date();
    const voicePassed = cur.date && now > cur.voiceDeadline;
    $("voiceTipWrap").classList.toggle("sage", !voicePassed);
    $("voiceTip").textContent = voicePassed
      ? "已過整理截止 " + cur.voiceText + "，仍可填寫，但不保證來得及放進當次。"
      : (cur.date ? cur.voiceText + "。" : "活動前一週。") + "之後仍可填寫，但不保證來得及放進當次。";
    const closed = cur.date && now > cur.regDeadline;
    $("closedNote").hidden = !closed;
    form.querySelectorAll('input[name="att"]').forEach((r) => {
      const live = r.value !== VOICE;
      r.disabled = closed && live;
      r.closest("label").classList.toggle("off", closed && live);
      if (closed && live && r.checked) form.querySelector('input[value="' + VOICE + '"]').checked = true;
    });
    syncAttendance();
  }

  function syncAttendance() {
    const voice = attValue() === VOICE;
    $("liveSection").hidden = voice;
    $("voiceOnly").hidden = !voice;
  }

  function showError(msg) { err.textContent = msg; err.hidden = false; err.scrollIntoView({ behavior: "smooth", block: "center" }); }

  function validate() {
    if (!$("scenario").value) return "請選擇這個困擾最常發生在哪裡。";
    if (!$("gender").value) return "請選擇性別（也可以選「不便透露」）。";
    if (!$("age").value) return "請選擇年齡區間。";
    if (!$("q0").value.trim()) return "請先寫下第一題的心聲，讓我們能更貼近你的需要。";
    if (attValue() !== VOICE) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($("email").value.trim())) return "請填寫正確格式的 Email，報名截止後會用它寄送 Zoom 連結。";
      if (!$("donated").checked) return "請勾選「已完成一次捐款（不限金額）」。";
      if (!$("agreed").checked) return "請勾選確認已閱讀並同意事前準備與會議室規則（a～i）。";
    }
    return "";
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    const problem = validate();
    if (problem) { showError(problem); return; }
    if (!CFG.APPS_SCRIPT_URL) { showError("網站還沒連接 Google 試算表，這筆資料沒有送出。請主辦方先完成設定。"); return; }

    const voice = attValue() === VOICE;
    const payload = {
      session: cur.key,
      title: cur.topic.title,
      nickname: $("nickname").value.trim() || "匿名",
      scenario: $("scenario").value,
      gender: $("gender").value,
      age: $("age").value,
      attendance: attValue(),
      email: voice ? "" : $("email").value.trim(),
      donated: !voice && $("donated").checked,
      agreed: !voice && $("agreed").checked,
      answers: cur.questions.map((q, i) => ({ q, a: $("q" + i).value.trim() })),
      website: $("website").value
    };

    const btn = $("submitBtn");
    btn.disabled = true; btn.textContent = "正在安心送出…";
    try {
      const res = await fetch(CFG.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify(payload) });
      const out = await res.json();
      if (!out.ok) { showError(out.error || "送出失敗，請稍後再試一次。"); return; }
      $("doneTitle").textContent = voice ? "已收到你的心聲，謝謝你的真誠分享" : "謝謝你願意把真實的心聲交給我們";
      $("doneText").textContent = voice
        ? "我們會把你的分享放進當天集體清理與新信念建立的祝福裡；課後上架 Podcast 時，也歡迎你來收聽。"
        : "你的回覆與報名資訊已送達。報名截止後，我們會統一寄出 Zoom 連結與事前提醒，請留意信箱，也記得檢查垃圾郵件。";
      form.hidden = true; $("doneView").hidden = false;
      $("doneView").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (ex) {
      console.error(ex);
      showError("送出時遇到網路問題，資料沒有送出，請稍後再試一次。如果一直失敗，可以透過官方 LINE 或 IG 私訊告訴我們。");
    } finally {
      btn.disabled = false; btn.textContent = "送出 →";
    }
  });

  $("againBtn").addEventListener("click", () => {
    form.reset(); renderCurrent();
    $("doneView").hidden = true; form.hidden = false;
  });
  form.addEventListener("change", (e) => { if (e.target.name === "att") syncAttendance(); });

  // 使用者開始填寫後，就不再因為背景更新而重畫題目，避免打好的字被清掉
  let typing = false;
  form.addEventListener("input", () => { typing = true; });

  const onData = (d, fresh) => {
    fillCommon(d);
    const next = openSession(d.sessions, new Date());
    if (fresh && typing && cur && next && next.key === cur.key) { cur = Object.assign(next, { questions: cur.questions }); renderDeadlinesOnly(); return; }
    cur = next;
    if (!cur) { form.hidden = true; $("noneView").hidden = false; return; }
    form.hidden = !$("doneView").hidden; $("noneView").hidden = true;
    renderCurrent();
  };
  const ret = loadData(onData);
  if (ret && typeof ret.then === "function") ret.then((d) => onData(d, true));

  function renderDeadlinesOnly() {
    $("curDate").innerHTML = '<span class="nw">' + esc(cur.dateText) + "</span>" + (cur.date ? '　<span class="nw">' + esc(cur.timeText) + "</span>" : "");
    $("regTip").textContent = cur.regText;
    renderDeadlines();
  }
}
