/*
 * 網站設定
 * ------------------------------------------------------------
 * 1. APPS_SCRIPT_URL：部署 Google Apps Script 後拿到的「網頁應用程式」網址，貼在引號裡。
 *    貼上後，網站會從你的 Google 試算表讀取「設定」與「場次」，報名資料也會存回試算表。
 * 2. DEFAULTS：試算表還沒接上、或暫時讀不到時，網站會先用這裡的內容顯示。
 *    平常請直接改 Google 試算表，不需要改這個檔案。
 */
window.SITE_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbxresZJPjRuEFrWW_o033mVhdQOv4nlvpNFq0SrsPIeAXqQ8RXrT1WirB4AOMlDah19OA/exec",

  DEFAULTS: {
    settings: {
      brand: "[品牌名稱]",
      ig: "",
      podcast: "",
      mia: "",
      line: "",
      cameraRule: ""
    },
    // key 對應場次（2026-12 是首場，2027-01～2027-12 是 2027 年度）。
    // date 格式：2026-12-26；start / end 格式：20:00。沒填的會顯示「日期公布中」。
    // 每一場「結束時間」過後，網站會自動開放下一場報名；沒填結束時間就以當天 23:59 計算。
    sessions: [
      { key: "2026-12", date: "2026-12-26", start: "", end: "" },
      { key: "2027-01", date: "", start: "", end: "" },
      { key: "2027-02", date: "", start: "", end: "" },
      { key: "2027-03", date: "", start: "", end: "" },
      { key: "2027-04", date: "", start: "", end: "" },
      { key: "2027-05", date: "", start: "", end: "" },
      { key: "2027-06", date: "", start: "", end: "" },
      { key: "2027-07", date: "", start: "", end: "" },
      { key: "2027-08", date: "", start: "", end: "" },
      { key: "2027-09", date: "", start: "", end: "" },
      { key: "2027-10", date: "", start: "", end: "" },
      { key: "2027-11", date: "", start: "", end: "" },
      { key: "2027-12", date: "", start: "", end: "" }
    ]
  }
};
