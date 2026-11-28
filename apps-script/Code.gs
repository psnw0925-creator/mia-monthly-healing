/**
 * 每月線上公益信念療癒｜Google 試算表後端
 * ------------------------------------------------------------
 * 用法（詳細步驟見 README）：
 *  1. 在 Google 試算表選「擴充功能 → Apps Script」，把這整份貼上並儲存。
 *  2. 上方選單選函式「setup」，按「執行」，依畫面授權。會自動建立「設定」「場次」「回覆」三個分頁。
 *  3. 「部署 → 新增部署作業 → 網頁應用程式」：執行身分選「我」、存取權選「所有人」，部署後複製網址。
 *  4. 把網址貼到網站的 assets/config.js 的 APPS_SCRIPT_URL:"https://script.google.com/macros/s/AKfycbxresZJPjRuEFrWW_o033mVhdQOv4nlvpNFq0SrsPIeAXqQ8RXrT1WirB4AOMlDah19OA/exec"。
 * 之後只要改試算表內容，網站就會跟著更新；改了這份程式碼才需要重新部署。
 */

var SHEET_SETTINGS = '設定';
var SHEET_SESSIONS = '場次';
var SHEET_RESPONSES = '回覆';
var DAY = 864e5, HOUR = 36e5, MIN = 6e4, TW = 8 * HOUR;

var SETTING_KEYS = [
  ['brand', '品牌名稱', '[品牌名稱]', '顯示在網站左上角與頁尾'],
  ['mia', 'Mia 預約網站連結', '', '完整網址，例如 https://...；留空就不顯示'],
  ['line', '官方 LINE 連結', '', '完整網址；也用在「加入官方 LINE，開放時通知你」按鈕。留空就不顯示'],
  ['ig', 'IG 連結', '', '完整網址；留空就不顯示'],
  ['podcast', 'Podcast 連結', '', '完整網址；留空就不顯示'],
  ['cameraRule', '鏡頭規則', '', '顯示在常見問題「一定要開鏡頭或發言嗎？」，例如：鏡頭可以自由選擇開或關。']
];

// 回覆分頁欄位（順序不要改）
var RESPONSE_HEADERS = ['送出時間', '場次代號', '主題', '暱稱', '困擾場域', '參與意願', '需寄 Zoom 連結', 'Email', '已捐款', '同意規則',
  'Q1 題目', 'Q1 回覆', 'Q2 題目', 'Q2 回覆', 'Q3 題目', 'Q3 回覆', '心聲趕上整理', '在報名截止前送出', '重複報名'];
var COL_KEY = 1, COL_NEED = 6, COL_EMAIL = 7;

var DEFAULT_TOPICS = [
  {
    "key": "2026-12",
    "label": "2026・12 月",
    "title": "當初想做的事還沒完成，現在卻覺得只能這樣了",
    "questions": [
      "曾有一件你很想嘗試或完成的事，現在卻被你放在「算了、現實不允許」的抽屜裡嗎？是什麼事？",
      "當你想到「如果這輩子就這樣過下去」時，心裡最真實的情緒是什麼？",
      "即使在現有的生活條件下，你還願意為「真實的自己」保留哪一丁點空間？"
    ]
  },
  {
    "key": "2027-01",
    "label": "2027・1 月",
    "title": "我有話想說，但沒人會想聽",
    "questions": [
      "最近哪一個場合，你明明有想法卻選擇安靜或附和別人？當時心裡最真實的 OS 是什麼？",
      "當你想表達不同意見或真實感受時，你最擔心發生什麼事？",
      "如果這場活動結束後，你希望自己在「開口說話」這件事上，哪一點變得不一樣？"
    ]
  },
  {
    "key": "2027-02",
    "label": "2027・2 月",
    "title": "我說不出「不」，怕一拒絕就失去了關係",
    "questions": [
      "最近一次你明明不想答應、最後卻還是點頭的事情是什麼？當時發生了什麼？",
      "在「說出拒絕」的那一瞬間，你腦海中最害怕出現的畫面或後果是什麼？",
      "這次活動後，你最希望自己能在哪一種關係（職場／伴侶／家人／朋友）裡學會溫柔地劃下界線？"
    ]
  },
  {
    "key": "2027-03",
    "label": "2027・3 月",
    "title": "我必須隨時都很罩，不能讓人看到我的脆弱",
    "questions": [
      "在生活或工作裡，哪一件事讓你覺得「我非扛不可，沒有人能替我分擔」？",
      "當你想到要向別人開口求助或承認「我做不到」時，心裡最卡住的感覺是什麼？",
      "如果你可以暫時卸下「很罩、很堅強」的角色一小時，你最想對自己說什麼？"
    ]
  },
  {
    "key": "2027-04",
    "label": "2027・4 月",
    "title": "看著別人都在往前走，落後的我，真沒價值",
    "questions": [
      "滑社群或參加聚會時，看到別人的哪一種狀態最容易勾起你的「進度焦慮」？",
      "這份焦慮背後，你其實最擔心自己「錯過了什麼」或「變成了什麼樣子」？",
      "拿掉外界的時間表後，你內心真正渴望的生活樣貌是什麼？"
    ]
  },
  {
    "key": "2027-05",
    "label": "2027・5 月",
    "title": "我想為自己而活，卻總覺得對不起家人",
    "questions": [
      "在與原生家庭互動時，哪一句話或哪一種情境最容易讓你瞬間產生「罪惡感」？",
      "為了當一個「讓家人放心／滿意的孩子」，你目前正壓抑著哪一部分的自己？",
      "在不傷害彼此的前提下，你最渴望在家庭關係中拿回哪一項自主權？"
    ]
  },
  {
    "key": "2027-06",
    "label": "2027・6 月",
    "title": "在關係裡我總是很懂事，卻越來越委屈",
    "questions": [
      "在親密關係或曖昧互動中，你最常吞回去、不敢說出口的一句話或一個需求是什麼？",
      "你擔心如果把這個真實需求說出來，對方會怎麼看待你？",
      "在一段理想的關係裡，你希望自己可以如何被對待、被接住？"
    ]
  },
  {
    "key": "2027-07",
    "label": "2027・7 月",
    "title": "我努力工作卻還是好怕沒錢，連花錢都在內疚",
    "questions": [
      "最近一次你在花錢或做財務決定時，哪一個時刻讓你覺得最緊繃、最焦慮或最內疚？",
      "當你想到「錢不夠」或「未來沒保障」時，腦海中最害怕發生的情境是什麼？",
      "如果金錢不再是讓你緊繃的壓力來源，你最想用這份餘裕來支持自己做什麼？"
    ]
  },
  {
    "key": "2027-08",
    "label": "2027・8 月",
    "title": "他們拿我的身材開玩笑，我跟著笑，心裡卻好受傷",
    "questions": [
      "最近一次家人或朋友拿你的外表或身材開玩笑時，你當下的反應是什麼？心裡最真實的 OS 是什麼？",
      "如果你說出「這句話讓我不舒服」，你最害怕對方會怎麼回應，或怎麼看待你？",
      "如果可以回到那個被取笑的小時候，你最想對當時的自己說哪一句話？"
    ]
  },
  {
    "key": "2027-09",
    "label": "2027・9 月",
    "title": "被稱讚的時候，我第一句話總是「沒有啦，只是運氣好」",
    "questions": [
      "最近一次有人稱讚或肯定你，你脫口而出的第一句話是什麼？當時心裡真實的 OS 是什麼？",
      "如果你大方回答「謝謝，我也覺得自己做得很好」，你最擔心別人會怎麼看你？",
      "如果你能完整收下一句讚美，你最希望聽見誰，對你說哪一句話？"
    ]
  },
  {
    "key": "2027-10",
    "label": "2027・10 月",
    "title": "大家有事都找我傾訴，可我難過的時候誰來接住我？",
    "questions": [
      "最近一次你花力氣安撫或傾聽別人，其實自己心裡也很累或也很悶，是發生在什麼時候？",
      "當你感到委屈或低潮時，為什麼會猶豫要不要向身邊的人開口？",
      "如果今天有一個完全懂你、不會評判你的人坐在你面前，你最想對他說什麼？"
    ]
  },
  {
    "key": "2027-11",
    "label": "2027・11 月",
    "title": "有些朋友漸漸走散了，我不想勉強卻又有點失落",
    "questions": [
      "哪一段關係的疏遠或轉變，讓你最近心裡有一點說不出的失落、尷尬或卡住？",
      "在面對不想參加的聚會或漸行漸遠的朋友時，你最擔心自己被貼上什麼標籤？",
      "對你來說，現階段理想的友誼或社交狀態應該是什麼樣子？"
    ]
  },
  {
    "key": "2027-12",
    "label": "2027・12 月",
    "title": "平常都忍得好好的，卻突然對最親近的人發脾氣，好內疚",
    "questions": [
      "最近一次你對身邊親近的人發脾氣、不耐煩或情緒失控，事後回想，其實前面已經累積了什麼？",
      "情緒爆發之後，你最常對自己說的一句責備的話是什麼？",
      "走過這一年，如果你想給「一直在努力撐著、偶爾也會失控的自己」一個擁抱，你會怎麼抱抱自己？"
    ]
  }
];

/* ---------- 初次設定 ---------- */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var st = ss.getSheetByName(SHEET_SETTINGS) || ss.insertSheet(SHEET_SETTINGS);
  if (st.getLastRow() === 0) {
    st.appendRow(['項目', '內容', '說明']);
    SETTING_KEYS.forEach(function (k) { st.appendRow([k[1], k[2], k[3]]); });
    st.getRange('A1:C1').setFontWeight('bold').setBackground('#DFE6D8');
    st.setColumnWidth(1, 160); st.setColumnWidth(2, 360); st.setColumnWidth(3, 460);
    st.setFrozenRows(1);
  }

  var se = ss.getSheetByName(SHEET_SESSIONS) || ss.insertSheet(SHEET_SESSIONS);
  if (se.getLastRow() === 0) {
    se.getRange('A:A').setNumberFormat('@');           // 場次代號保持文字，避免被當成日期
    se.getRange('E:F').setNumberFormat('@');           // 時間保持文字
    se.appendRow(['場次代號（不要改）', '月份', '主題', '日期（例：2027/1/17）', '開始時間（例：20:00）', '結束時間（例：21:30）', 'Q1 題目', 'Q2 題目', 'Q3 題目']);
    DEFAULT_TOPICS.forEach(function (t) {
      se.appendRow([t.key, t.label, t.title, t.key === '2026-12' ? '2026/12/26' : '', '', '', t.questions[0], t.questions[1], t.questions[2]]);
    });
    se.getRange('A1:I1').setFontWeight('bold').setBackground('#DFE6D8');
    se.setColumnWidth(1, 140); se.setColumnWidth(3, 320); se.setColumnWidth(4, 160);
    [7, 8, 9].forEach(function (c) { se.setColumnWidth(c, 360); });
    se.setFrozenRows(1);
  }

  var re = ss.getSheetByName(SHEET_RESPONSES) || ss.insertSheet(SHEET_RESPONSES);
  if (re.getLastRow() === 0) {
    re.getRange('B:B').setNumberFormat('@');
    re.appendRow(RESPONSE_HEADERS);
    re.getRange(1, 1, 1, RESPONSE_HEADERS.length).setFontWeight('bold').setBackground('#F8E3D4');
    re.setFrozenRows(1);
  }

  var first = ss.getSheetByName('工作表1') || ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 3) ss.deleteSheet(first);
}

/* ---------- 試算表上方的「活動工具」選單 ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('活動工具')
    .addItem('取得某一場的 Zoom 寄送名單', 'showEmailList')
    .addToUi();
}

function showEmailList() {
  var ui = SpreadsheetApp.getUi();
  var cfg = readConfig_();
  var open = openSession_(cfg.sessions, new Date());
  var hint = open ? '（目前開放報名的是 ' + open.key + '）' : '';
  var ask = ui.prompt('取得寄送名單', '請輸入場次代號，例如 2026-12、2027-01' + hint + '：', ui.ButtonSet.OK_CANCEL);
  if (ask.getSelectedButton() !== ui.Button.OK) return;
  var key = String(ask.getResponseText()).trim() || (open && open.key) || '';
  var rows = getSheet_(SHEET_RESPONSES).getDataRange().getValues().slice(1);
  var seen = {}, list = [];
  rows.forEach(function (r) {
    var email = String(r[COL_EMAIL] || '').trim();
    if (String(r[COL_KEY]) === key && r[COL_NEED] === '是' && email && !seen[email.toLowerCase()]) { seen[email.toLowerCase()] = 1; list.push(email); }
  });
  var html = HtmlService.createHtmlOutput(
    '<p style="font-family:sans-serif">' + escapeHtml_(key) + '，共 ' + list.length + ' 位需要寄送 Zoom 連結（已去除重複）。可直接全選複製到密件副本：</p>' +
    '<textarea style="width:100%;height:220px">' + escapeHtml_(list.join(', ')) + '</textarea>'
  ).setWidth(520).setHeight(330);
  ui.showModalDialog(html, escapeHtml_(key) + ' 寄送名單');
}

/* ---------- 網站讀取設定 ---------- */
function doGet() {
  return json_(readConfig_());
}

function readConfig_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone();
  var settings = {};
  var labelToKey = {};
  SETTING_KEYS.forEach(function (k) { labelToKey[k[1]] = k[0]; });
  getSheet_(SHEET_SETTINGS).getDataRange().getValues().slice(1).forEach(function (r) {
    var key = labelToKey[String(r[0]).trim()];
    if (key) settings[key] = String(r[1] == null ? '' : r[1]).trim();
  });
  var sessions = getSheet_(SHEET_SESSIONS).getDataRange().getValues().slice(1).map(function (r) {
    return { key: fmtKey_(r[0], tz), date: fmtDate_(r[3], tz), start: fmtTime_(r[4], tz), end: fmtTime_(r[5], tz),
      q1: String(r[6] || ''), q2: String(r[7] || ''), q3: String(r[8] || '') };
  }).filter(function (s) { return /^\d{4}-\d{2}$/.test(s.key); });
  return { settings: settings, sessions: sessions };
}

/* ---------- 網站送出報名 ---------- */
function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.website) return json_({ ok: true });            // 防機器人欄位，有填就默默略過
    var key = String(p.session || '').trim();
    var cfg = readConfig_();
    var now = new Date();
    var s = cfg.sessions.filter(function (x) { return x.key === key; })[0];
    if (!s) return json_({ ok: false, error: '找不到這個場次，請重新整理頁面後再試一次。' });
    var open = openSession_(cfg.sessions, now);
    if (!open || open.key !== key) return json_({ ok: false, error: '這一場目前沒有開放報名，請重新整理頁面看看現在開放的是哪一場。' });

    var answers = Array.isArray(p.answers) ? p.answers.slice(0, 3) : [];
    if (!answers[0] || !String(answers[0].a || '').trim()) return json_({ ok: false, error: '第一題為必填。' });
    var voiceOnly = String(p.attendance || '').indexOf('無法參與') >= 0;
    var email = voiceOnly ? '' : String(p.email || '').trim();
    if (!voiceOnly && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'Email 格式不正確。' });

    var voiceOk = '日期未定', regOk = '日期未定';
    if (s.date) {
      var t = times_(s);
      voiceOk = now <= t.voiceDeadline ? '是' : '否（超過前一週）';
      regOk = now <= t.regDeadline ? '是' : '否（超過報名截止）';
    }
    var need = voiceOnly ? '否' : (regOk.indexOf('否') === 0 ? '否（逾期報名）' : '是');

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = getSheet_(SHEET_RESPONSES);
      var dup = '';
      if (email) {
        var lower = email.toLowerCase();
        var existing = sheet.getDataRange().getValues().slice(1);
        if (existing.some(function (r) { return String(r[COL_KEY]) === key && String(r[COL_EMAIL]).trim().toLowerCase() === lower; })) dup = '是（同 Email 已報過這一場）';
      }
      var row = [
        now, key, clip_(titleOf_(key) || p.title, 100), clip_(p.nickname || '匿名', 40), clip_(p.scenario, 20), clip_(p.attendance, 40),
        need, email, voiceOnly ? '免填' : (p.donated ? '是' : '否'), voiceOnly ? '免填' : (p.agreed ? '是' : '否')
      ];
      for (var i = 0; i < 3; i++) {
        var a = answers[i] || {};
        row.push(clip_(a.q, 300), clip_(a.a, 2000));
      }
      row.push(voiceOk, regOk, dup);
      sheet.appendRow(row.map(safe_));
    } finally { lock.releaseLock(); }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: '伺服器暫時無法處理，請稍後再試一次。' });
  }
}

/* ---------- 開放規則與時間（以台灣時間計算） ---------- */
function times_(s) {
  var d = s.date.split('-');
  var day = Date.UTC(+d[0], +d[1] - 1, +d[2]) - TW;            // 台灣時間當天 00:00
  var hm = function (v, fallback) { var x = (v || fallback).split(':'); return (+x[0]) * HOUR + (+x[1]) * MIN; };
  return {
    end: new Date(day + hm(s.end, '23:59')),
    voiceDeadline: new Date(day - 7 * DAY + hm('', '23:59')),
    regDeadline: new Date(day - 3 * DAY + hm('', '15:00'))
  };
}
// 一次只開放一場：依順序第一個還沒結束的場次
function openSession_(sessions, now) {
  for (var i = 0; i < sessions.length; i++) {
    var s = sessions[i];
    if (!s.date || now < times_(s).end) return s;
  }
  return null;
}

/* ---------- 小工具 ---------- */
function titleOf_(key) {
  var row = getSheet_(SHEET_SESSIONS).getDataRange().getValues().slice(1).filter(function (r) { return fmtKey_(r[0], 'Asia/Taipei') === key; })[0];
  return row ? String(row[2] || '') : '';
}
function getSheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('找不到分頁：' + name + '，請先執行 setup');
  return sh;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clip_(v, max) { return String(v == null ? '' : v).slice(0, max); }
// 避免有人輸入 = + - @ 開頭的內容被試算表當成公式執行
function safe_(v) { return (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) ? "'" + v : v; }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function fmtKey_(v, tz) {
  if (isDate_(v)) return Utilities.formatDate(v, tz, 'yyyy-MM');
  var m = String(v || '').trim().match(/^(\d{4})[\/\-.](\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) : '';
}
function fmtDate_(v, tz) {
  if (!v) return '';
  if (isDate_(v)) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  var m = String(v).trim().match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function fmtTime_(v, tz) {
  if (!v) return '';
  if (isDate_(v)) return Utilities.formatDate(v, tz, 'HH:mm');
  var m = String(v).trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}
function escapeHtml_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
