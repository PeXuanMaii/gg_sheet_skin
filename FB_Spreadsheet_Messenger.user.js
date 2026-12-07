// ==UserScript==
// @name         FB Spreadsheet Messenger
// @namespace    https://github.com/pexuanmaii
// @version      2.1.0
// @description  Google Sheets-style UI for native Facebook Messenger (read + send)
// @match        https://www.facebook.com/*
// @match        https://web.facebook.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  if (window.__FB_SHEET_MESSENGER__) return;
  window.__FB_SHEET_MESSENGER__ = true;

  const CONFIG = {
    refreshDelay: 350,
    maxMessages: 150,
    minRows: 60,
    extraRows: 25,
    cols: 8,
    colWidths: [120, 150, 560, 100, 100, 100, 100, 100],
    cellMaxChars: 140,
    docTitle: "Báo cáo tuần",
    tabTitle: "Báo cáo tuần - Google Trang tính",
    headers: ["Thời gian", "Người gửi", "Nội dung"],
    selectors: {
      main: '[role="main"]',
      grid: '[role="grid"][aria-label="Đoạn chat"]',
      row: '[role="row"]',
      message: '[role="button"][aria-label^="Nhập, Tin nhắn do"]',
      composer: '[role="textbox"][contenteditable="true"]',
      sendButton: '[role="button"][aria-label="Nhấn Enter để gửi"], [aria-label="Gửi"], [aria-label="Send"], [aria-label="Press enter to send"]'
    }
  };

  const NOISE = /^(·|Đang hoạt động|Hoạt động .* trước|\d+\s*(giây|phút|giờ|ngày|tuần)|Chưa đọc)$/i;

  const STATE = {
    active: true,
    contacts: [],
    messages: [],
    selectedContact: null,
    observer: null,
    refreshTimer: null,
    sel: { r: 1, c: 2 },
    gridSig: "",
    tabsSig: "",
    hidden: false,
    editing: false,
    oldTitle: document.title
  };

  // ==========================================
  // 1. UTILITIES
  // ==========================================

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  function escapeHTML(v) {
    return String(v ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  const colLetter = i => String.fromCharCode(65 + i);

  function scheduleRefresh() {
    clearTimeout(STATE.refreshTimer);
    STATE.refreshTimer = setTimeout(refreshAll, CONFIG.refreshDelay);
  }

  // ==========================================
  // 2. CONTACT ADAPTER
  // ==========================================

  function getContacts() {
    const grid = $(CONFIG.selectors.grid);
    if (!grid) return [];

    return $$(CONFIG.selectors.row, grid).map((row, index) => {
      const lines = (row.innerText || "")
        .split("\n").map(s => s.trim())
        .filter(s => s && !NOISE.test(s));
      return { index, name: lines[0] || "", element: row };
    }).filter(c => c.name);
  }

  function openContact(contact) {
    if (!contact?.element?.isConnected) return;
    STATE.selectedContact = contact;
    STATE.sel = { r: 1, c: 2 };
    STATE.gridSig = "";
    contact.element.click();
    scheduleRefresh();
  }

  // ==========================================
  // 3. MESSAGE ADAPTER
  // ==========================================

  function parseMessage(element) {
    const label = element.getAttribute("aria-label") || "";
    const match = label.match(/^Nhập,\s*Tin nhắn do (.+?) gửi lúc /);
    if (!match) return null;

    const remaining = label.slice(match[0].length);
    const sep = remaining.lastIndexOf(": ");
    if (sep < 0) return null;

    return {
      sender: match[1],
      timestamp: remaining.slice(0, sep),
      content: remaining.slice(sep + 2)
    };
  }

  function getMessages() {
    return $$(CONFIG.selectors.message)
      .map(parseMessage)
      .filter(Boolean)
      .slice(-CONFIG.maxMessages);
  }

  function getConversationTitle() {
    const main = $(CONFIG.selectors.main);
    if (!main) return "";
    const title = $$("h3", main).find(el =>
      el.innerText?.trim() && !["Tin nhắn", "Soạn"].includes(el.innerText.trim())
    );
    return (title?.innerText || "").trim().replace(/^Cuộc trò chuyện với\s+/i, "");
  }

  // ==========================================
  // 4. STYLE
  // ==========================================

  const STYLE = `
    #fbsm-root {
      position: fixed; inset: 0; z-index: 2147483000;
      background: #f9fbfd; color: #1f1f1f;
      font-family: "Google Sans", Roboto, Arial, sans-serif;
      font-size: 13px; display: flex; flex-direction: column;
    }
    #fbsm-root.hidden { display: none; }
    #fbsm-root * { box-sizing: border-box; }
    #fbsm-root button { font-family: inherit; }

    /* title bar */
    #fbsm-title { height: 56px; min-height: 56px; display: flex; align-items: center; padding: 0 16px; gap: 10px; }
    #fbsm-title .doc { font-size: 18px; color: #1f1f1f; padding: 2px 6px; border-radius: 4px; }
    #fbsm-title .doc:hover { outline: 1px solid #747775; }
    #fbsm-title .star { color: #5f6368; font-size: 16px; }
    #fbsm-menu { display: flex; gap: 2px; margin-left: 8px; }
    #fbsm-menu span { padding: 4px 8px; border-radius: 4px; color: #1f1f1f; cursor: default; }
    #fbsm-menu span:hover { background: #e9eef6; }
    #fbsm-title .right { margin-left: auto; display: flex; align-items: center; gap: 8px; }
    #fbsm-status { color: #5f6368; font-size: 12px; margin-right: 4px; }
    .fbsm-icon { width: 32px; height: 32px; border: 0; border-radius: 50%; background: transparent; cursor: pointer; font-size: 16px; color: #444746; }
    .fbsm-icon:hover { background: #e1e5ea; }
    .fbsm-share { background: #c2e7ff; border: 0; border-radius: 18px; padding: 9px 20px; color: #001d35; font-weight: 500; cursor: default; }

    /* toolbar */
    #fbsm-toolbar { height: 38px; min-height: 38px; margin: 0 12px 6px; padding: 0 12px; background: #edf2fa; border-radius: 20px; display: flex; align-items: center; gap: 2px; color: #444746; }
    #fbsm-toolbar span { min-width: 28px; height: 28px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; border-radius: 4px; cursor: default; font-size: 14px; }
    #fbsm-toolbar span:hover { background: #dde3ea; }
    #fbsm-toolbar i { width: 1px; height: 20px; background: #c7c7c7; margin: 0 6px; }

    /* formula bar */
    #fbsm-formula { height: 28px; min-height: 28px; display: flex; align-items: center; background: #fff; border-top: 1px solid #c7c7c7; border-bottom: 1px solid #c7c7c7; }
    #fbsm-namebox { width: 92px; padding: 0 12px; color: #1f1f1f; border-right: 1px solid #c7c7c7; height: 100%; display: flex; align-items: center; }
    #fbsm-fx { padding: 0 12px; color: #5f6368; font-style: italic; font-family: serif; font-size: 15px; border-right: 1px solid #c7c7c7; height: 100%; display: flex; align-items: center; }
    #fbsm-fvalue { padding: 0 10px; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: Arial, sans-serif; }

    /* grid */
    #fbsm-grid { flex: 1; overflow: auto; background: #fff; min-height: 0; scrollbar-width: thin; scrollbar-color: #c4c7c5 transparent; }
    #fbsm-table { border-collapse: separate; border-spacing: 0; table-layout: fixed; font-family: Arial, sans-serif; }
    #fbsm-table th, #fbsm-table td { height: 21px; border-right: 1px solid #e2e3e3; border-bottom: 1px solid #e2e3e3; }
    #fbsm-table th { background: #f8f9fa; color: #444746; font-weight: 400; font-size: 11px; text-align: center; border-right-color: #c7c7c7; border-bottom-color: #c7c7c7; user-select: none; }
    #fbsm-table thead th { position: sticky; top: 0; z-index: 2; height: 22px; }
    #fbsm-table tbody th { position: sticky; left: 0; z-index: 1; }
    #fbsm-table .corner { left: 0; z-index: 3; }
    #fbsm-table th.hl { background: #d3e3fd; color: #041e49; }
    #fbsm-table td { padding: 0 3px; white-space: nowrap; overflow: visible; font-size: 13px; position: relative; cursor: cell; background: transparent; }
    #fbsm-table tr.head td { font-weight: 700; background: #f8f9fa; overflow: hidden; }
    #fbsm-table td.sel { outline: 2px solid #1a73e8; outline-offset: -2px; z-index: 1; }
    #fbsm-table td.out { color: #137333; }

    /* in-cell editor (used to type and send a message) */
    #fbsm-editor { position: absolute; left: 0; top: 0; z-index: 5; width: 100%; height: 100%; border: 0; outline: 2px solid #1a73e8; outline-offset: -2px; background: #fff; padding: 0 3px; font: 13px Arial, sans-serif; color: #1f1f1f; }

    /* sheet tabs */
    #fbsm-tabs { height: 38px; min-height: 38px; display: flex; align-items: stretch; background: #f9fbfd; border-top: 1px solid #c7c7c7; }
    #fbsm-tabs .tools { display: flex; align-items: center; padding: 0 8px; gap: 4px; color: #444746; border-right: 1px solid #e0e0e0; }
    #fbsm-tabs .tools span { width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; font-size: 18px; cursor: default; }
    #fbsm-tabs .tools span:hover { background: #e1e5ea; }
    #fbsm-tablist { display: flex; overflow-x: auto; flex: 1; scrollbar-width: none; }
    #fbsm-tablist::-webkit-scrollbar { display: none; }
    .fbsm-tab { flex: none; max-width: 170px; padding: 0 16px; display: flex; align-items: center; color: #444746; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-bottom: 3px solid transparent; }
    .fbsm-tab:hover { background: #e9eef6; }
    .fbsm-tab.active { background: #e6f4ea; color: #137333; font-weight: 600; border-bottom-color: #188038; }
  `;

  // ==========================================
  // 5. UI
  // ==========================================

  function createUI() {
    if ($("#fbsm-root")) return;

    const style = document.createElement("style");
    style.id = "fbsm-style";
    style.textContent = STYLE;
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "fbsm-root";
    root.innerHTML = `
      <div id="fbsm-title">
        <svg width="24" height="32" viewBox="0 0 28 38" aria-hidden="true">
          <path d="M2 0h16l10 10v26a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2z" fill="#0f9d58"/>
          <path d="M18 0l10 10H20a2 2 0 0 1-2-2z" fill="#87ceac"/>
          <rect x="6" y="16" width="16" height="14" fill="#fff"/>
          <path d="M6 21h16M6 26h16M12 16v14" stroke="#0f9d58" stroke-width="1.5"/>
        </svg>
        <div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="doc">${escapeHTML(CONFIG.docTitle)}</span>
            <span class="star">☆</span>
          </div>
          <div id="fbsm-menu">
            <span>Tệp</span><span>Chỉnh sửa</span><span>Xem</span><span>Chèn</span>
            <span>Định dạng</span><span>Dữ liệu</span><span>Công cụ</span><span>Tiện ích</span><span>Trợ giúp</span>
          </div>
        </div>
        <div class="right">
          <span id="fbsm-status">Đang kết nối...</span>
          <button class="fbsm-icon" id="fbsm-refresh" title="Làm mới">↻</button>
          <button class="fbsm-icon" id="fbsm-close" title="Đóng">✕</button>
          <button class="fbsm-share">Chia sẻ</button>
        </div>
      </div>

      <div id="fbsm-toolbar">
        <span>↶</span><span>↷</span><span>🖶</span><i></i>
        <span>100%</span><span>₫</span><span>%</span><span>.0</span><i></i>
        <span><b>B</b></span><span><i style="all:unset;font-style:italic">I</i></span><span><s>S</s></span><span>A</span>
      </div>

      <div id="fbsm-formula">
        <div id="fbsm-namebox">C2</div>
        <div id="fbsm-fx">fx</div>
        <div id="fbsm-fvalue"></div>
      </div>

      <div id="fbsm-grid" tabindex="0"></div>

      <div id="fbsm-tabs">
        <div class="tools"><span>＋</span><span>≡</span></div>
        <div id="fbsm-tablist"></div>
      </div>
    `;
    document.body.appendChild(root);

    $("#fbsm-refresh").addEventListener("click", () => { STATE.gridSig = ""; refreshAll(); });
    $("#fbsm-close").addEventListener("click", destroyUI);

    $("#fbsm-grid").addEventListener("click", e => {
      const td = e.target.closest("td");
      if (td) select(Number(td.dataset.r), Number(td.dataset.c));
    });

    $("#fbsm-grid").addEventListener("dblclick", e => {
      const td = e.target.closest("td");
      if (!td) return;
      select(Number(td.dataset.r), Number(td.dataset.c));
      if (isComposeCell(STATE.sel.r, STATE.sel.c)) startEdit();
    });
  }

  // ==========================================
  // 6. SHEET TABS (contacts)
  // ==========================================

  function renderTabs() {
    const list = $("#fbsm-tablist");
    if (!list) return;

    const active = STATE.selectedContact?.name || getConversationTitle();
    const sig = STATE.contacts.map(c => c.name).join("|") + "#" + active;
    if (sig === STATE.tabsSig) return;
    STATE.tabsSig = sig;

    list.innerHTML = STATE.contacts.map(c =>
      `<div class="fbsm-tab ${c.name === active ? "active" : ""}" data-index="${c.index}" title="${escapeHTML(c.name)}">${escapeHTML(c.name)}</div>`
    ).join("");

    $$(".fbsm-tab", list).forEach(tab => {
      tab.addEventListener("click", () => {
        const contact = STATE.contacts.find(c => c.index === Number(tab.dataset.index));
        openContact(contact);
        STATE.tabsSig = "";
        renderTabs();
      });
    });

    $(".fbsm-tab.active", list)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ==========================================
  // 7. GRID (messages)
  // ==========================================

  function cellText(r, c) {
    if (r === 0) return CONFIG.headers[c] || "";
    const m = STATE.messages[r - 1];
    if (!m) return "";
    if (c === 0) return m.timestamp;
    if (c === 1) return m.sender;
    if (c === 2) return m.content || "[Tệp đính kèm]";
    return "";
  }

  function shortText(text) {
    const flat = text.replace(/\s+/g, " ");
    return flat.length > CONFIG.cellMaxChars ? flat.slice(0, CONFIG.cellMaxChars) + "…" : flat;
  }

  function renderGrid() {
    const box = $("#fbsm-grid");
    if (!box) return;

    if (STATE.editing) return; // do not wipe the editor while typing

    const msgs = getMessages();
    const sig = JSON.stringify(msgs.map(m => [m.sender, m.timestamp, m.content]));
    if (sig === STATE.gridSig) return;

    const firstRender = !STATE.gridSig;
    STATE.gridSig = sig;
    STATE.messages = msgs;

    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const rows = Math.max(msgs.length + 1 + CONFIG.extraRows, CONFIG.minRows);

    let html = `<table id="fbsm-table"><colgroup><col style="width:46px">`;
    CONFIG.colWidths.slice(0, CONFIG.cols).forEach(w => html += `<col style="width:${w}px">`);
    html += `</colgroup><thead><tr><th class="corner"></th>`;
    for (let c = 0; c < CONFIG.cols; c++) html += `<th data-c="${c}">${colLetter(c)}</th>`;
    html += `</tr></thead><tbody>`;

    for (let r = 0; r < rows; r++) {
      const msg = r > 0 ? msgs[r - 1] : null;
      html += `<tr class="${r === 0 ? "head" : ""}"><th data-r="${r}">${r + 1}</th>`;
      for (let c = 0; c < CONFIG.cols; c++) {
        const out = msg && msg.sender === "Bạn" && c === 1 ? "out" : "";
        html += `<td data-r="${r}" data-c="${c}" class="${out}">${escapeHTML(shortText(cellText(r, c)))}</td>`;
      }
      html += `</tr>`;
    }
    html += `</tbody></table>`;
    box.innerHTML = html;

    if (firstRender || nearBottom) {
      STATE.sel = { r: msgs.length + 1, c: 2 }; // first empty row of column C = compose cell
      box.scrollTop = box.scrollHeight;
    }
    select(STATE.sel.r, STATE.sel.c, false);
  }

  function select(r, c, scroll = true) {
    const rows = $$("#fbsm-table tbody tr").length;
    r = Math.min(Math.max(r, 0), rows - 1);
    c = Math.min(Math.max(c, 0), CONFIG.cols - 1);
    STATE.sel = { r, c };

    $$("#fbsm-table .sel").forEach(el => el.classList.remove("sel"));
    $$("#fbsm-table th.hl").forEach(el => el.classList.remove("hl"));

    const td = $(`#fbsm-table td[data-r="${r}"][data-c="${c}"]`);
    td?.classList.add("sel");
    $(`#fbsm-table thead th[data-c="${c}"]`)?.classList.add("hl");
    $(`#fbsm-table tbody th[data-r="${r}"]`)?.classList.add("hl");

    $("#fbsm-namebox").textContent = colLetter(c) + (r + 1);
    $("#fbsm-fvalue").textContent = cellText(r, c);

    if (scroll && td) td.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ==========================================
  // 8. KEYBOARD
  // ==========================================

  // ---- Compose & send ----

  // The first empty row of column C is the "compose cell".
  function isComposeCell(r, c) {
    return r === STATE.messages.length + 1 && c === 2;
  }

  function startEdit() {
    if (STATE.editing) return;
    const td = $(`#fbsm-table td[data-r="${STATE.sel.r}"][data-c="${STATE.sel.c}"]`);
    if (!td) return;

    const input = document.createElement("input");
    input.id = "fbsm-editor";
    input.autocomplete = "off";
    td.appendChild(input);
    STATE.editing = true;
    input.focus();

    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape") {
        endEdit();
      } else if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        const text = input.value.trim();
        endEdit();
        if (text) sendMessage(text);
      }
    });

    input.addEventListener("blur", () => setTimeout(endEdit, 0));
  }

  function endEdit() {
    if (!STATE.editing) return;
    STATE.editing = false;
    $("#fbsm-editor")?.remove();
    $("#fbsm-grid")?.focus();
    scheduleRefresh();
  }

  function sendMessage(text) {
    const scope = $(CONFIG.selectors.main) || document;
    const composer = $(CONFIG.selectors.composer, scope);

    if (!composer) {
      setStatus("Không tìm thấy ô soạn tin - hãy mở một cuộc trò chuyện");
      return;
    }

    // Put the text into Messenger's own composer.
    composer.focus();
    document.execCommand("selectAll", false, null);
    document.execCommand("insertText", false, text);

    setTimeout(() => {
      // Press Enter inside the composer.
      const opts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
      composer.dispatchEvent(new KeyboardEvent("keydown", opts));
      composer.dispatchEvent(new KeyboardEvent("keyup", opts));

      setTimeout(() => {
        // Fallback: if the text is still there, click the send button.
        if ((composer.innerText || "").trim()) {
          $(CONFIG.selectors.sendButton, scope)?.click();
        }
        composer.blur();
        STATE.gridSig = "";
        scheduleRefresh();
        setStatus("Đã gửi");
      }, 300);
    }, 80);
  }

  function onKeyDown(e) {
    if (e.altKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      STATE.hidden = !STATE.hidden;
      $("#fbsm-root")?.classList.toggle("hidden", STATE.hidden);
      return;
    }
    if (STATE.hidden || !$("#fbsm-root")) return;
    if (e.target?.id === "fbsm-editor") return; // the editor handles its own keys

    if (e.key === "Escape") {
      STATE.hidden = true;
      $("#fbsm-root").classList.add("hidden");
      return;
    }

    const { r, c } = STATE.sel;
    const moves = {
      ArrowUp: [r - 1, c], ArrowDown: [r + 1, c],
      ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1],
      Enter: [r + 1, c], Tab: [r, c + 1]
    };
    if (isComposeCell(r, c) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Printable key or IME key: open the editor and let the key flow into it.
      const printable = e.key.length === 1 || e.key === "Process" || e.keyCode === 229;
      if (printable) { startEdit(); return; }

      if (e.key === "Enter" || e.key === "F2") {
        e.preventDefault();
        e.stopPropagation();
        startEdit();
        return;
      }
    }

    if (!moves[e.key]) return;

    // Block keys from reaching the Messenger composer underneath.
    e.preventDefault();
    e.stopPropagation();
    select(...moves[e.key]);
  }

  document.addEventListener("keydown", onKeyDown, true);

  // ==========================================
  // 9. REFRESH
  // ==========================================

  function setStatus(text) {
    const s = $("#fbsm-status");
    if (s) s.textContent = text;
  }

  function refreshAll() {
    if (!STATE.active) return;

    document.title = CONFIG.tabTitle;

    if (!$(CONFIG.selectors.grid) || !$(CONFIG.selectors.main)) {
      setStatus("Đang chờ Messenger...");
      return;
    }

    STATE.contacts = getContacts();
    renderTabs();
    renderGrid();
    setStatus(`Đã lưu · ${STATE.contacts.length} trang tính`);
  }

  // ==========================================
  // 10. OBSERVER
  // ==========================================

  function startObserver() {
    STATE.observer?.disconnect();

    STATE.observer = new MutationObserver(mutations => {
      // Ignore changes caused by our own UI to avoid a render loop.
      const external = mutations.some(m => !m.target.closest?.("#fbsm-root") && m.target.parentElement?.closest?.("#fbsm-root") === null);
      if (external) scheduleRefresh();
    });

    STATE.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // ==========================================
  // 11. CLEANUP
  // ==========================================

  function destroyUI() {
    STATE.active = false;
    clearTimeout(STATE.refreshTimer);
    STATE.observer?.disconnect();
    STATE.observer = null;

    document.removeEventListener("keydown", onKeyDown, true);
    $("#fbsm-root")?.remove();
    $("#fbsm-style")?.remove();
    document.title = STATE.oldTitle;

    delete window.__FB_SHEET_MESSENGER__;
    console.log("[FBSM] UI destroyed.");
  }

  // ==========================================
  // 12. BOOTSTRAP
  // ==========================================

  function init() {
    if (!document.body) return;
    createUI();
    startObserver();
    refreshAll();
    console.log("[FBSM] Spreadsheet Messenger v2.1 initialized. Esc / Alt+S to hide or show.");
  }

  init();
})();
