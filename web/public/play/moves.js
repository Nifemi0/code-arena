// The "Moves" section of the menu: build a move recipe with sliders, see its
// budget, and equip it for practice. Recipes are checked with the chain's own
// rules (Rules.parseRecipe), so one that works here can be published as is
// with moves.Publish on chain. It draws itself into #moves and keeps the
// equipped recipe in localStorage.
(function (root) {
  "use strict";
  const R = root.Rules;
  const KINDS = [
    ["", "None"], ["D", "Dash"], ["S", "Steal"], ["P", "Pull coins"], ["H", "Shield"],
    ["T", "Stun"], ["I", "Untouchable"], ["K", "Knockback"],
  ];
  const sq = (d) => (d / R.U).toFixed(d % 100 ? 2 : d % 1000 ? 1 : 0).replace(/\.?0+$/, "") + " sq";
  const MODES = ["where you steer", "at the rival", "to nearest gold", "away from rival"];
  // per kind: [label of A, show A, label of B, show B]
  const LABELS = {
    D: [(a) => "distance " + sq(a * 500), (b) => MODES[b]],
    S: [(a) => a + " gold", (b) => "range " + sq(R.reach[b])],
    P: [(a) => a + (a > 1 ? " coins" : " coin"), (b) => "within " + b + " sq"],
    H: [null, null],
    T: [(a) => (a / R.TPS).toFixed(1) + "s stun", (b) => "range " + sq(R.reach[b])],
    I: [(a) => (a / R.TPS).toFixed(1) + "s", null],
    K: [(a) => "power " + a, (b) => "range " + sq(R.reach[b])],
  };

  const css = `
#moves { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 10px 14px; }
#moves summary { cursor: pointer; font-family: var(--display); font-size: 14px; letter-spacing: .04em; }
#moves summary span { font-family: var(--body); font-size: 12px; color: var(--gold); margin-left: 8px; }
#moves .mv-body { display: grid; gap: 8px; margin-top: 10px; font-size: 13px; }
#moves .mv-row { display: grid; grid-template-columns: 110px 1fr 1fr; gap: 8px; align-items: center; }
#moves label { display: grid; gap: 2px; color: var(--muted); font-size: 11px; }
#moves input[type=range] { width: 100%; accent-color: var(--gold); }
#moves select, #moves input[type=text] { font: 13px var(--body); color: var(--text); background: rgba(0,0,0,.25); border: 1px solid var(--line); border-radius: 8px; padding: 5px 6px; }
#moves .mv-budget { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
#moves .mv-bar { height: 6px; border-radius: 3px; background: rgba(0,0,0,.3); overflow: hidden; }
#moves .mv-bar i { display: block; height: 100%; background: var(--gold); }
#moves code { font-size: 12px; color: var(--gold); word-break: break-all; -webkit-user-select: text; user-select: text; }
#moves .mv-err { color: #ff6b6b; }
#moves .mv-note { color: var(--muted); font-size: 11px; line-height: 1.4; }
#moves .mv-go { display: flex; gap: 8px; }
#moves .mv-go button { flex: 1; }
#moves .mv-go button:disabled, #moves .mv-pub button:disabled { opacity: .45; cursor: default; }
#moves .mv-chain { border-top: 1px solid var(--line); padding-top: 8px; display: grid; gap: 6px; }
#moves .mv-chain [data-l="list"] { display: grid; gap: 6px; max-height: 220px; overflow-y: auto; }
#moves .mv-pub { display: flex; justify-content: space-between; align-items: center; gap: 8px; background: rgba(0,0,0,.2); border-radius: 10px; padding: 6px 8px; }
#moves .mv-pub small { display: block; color: var(--muted); font-size: 10px; }
#moves .mv-pub button, #moves .mv-sm { flex: none; padding: 4px 10px; font-size: 12px; }
@media (max-width: 560px) { #moves .mv-row { grid-template-columns: 1fr 1fr; } #moves .mv-row select { grid-column: 1 / -1; } }`;

  let equipped = "";
  try { equipped = localStorage.getItem("ca-move") || ""; } catch (e) {}
  if (equipped && R.parseRecipe(equipped).err) equipped = "";
  // index.html?move=<recipe> equips that move: the website's "Try it" button
  let fromLink = false;
  try {
    const m = new URLSearchParams(location.search).get("move");
    if (m && !R.parseRecipe(m).err) { equipped = m; fromLink = true; localStorage.setItem("ca-move", m); }
  } catch (e) {}
  const draft = { name: "Blink Thief", cd: 84, fx: [{ k: "D", a: 8, b: 2 }, { k: "S", a: 1, b: 1 }, { k: "", a: 1, b: 1 }] };
  function loadDraft(s) {
    const r = R.mustRecipe(s);
    draft.name = r.Name; draft.cd = r.CD;
    draft.fx = [0, 1, 2].map((i) => r.Fx[i] ? { k: r.Fx[i].Kind, a: r.Fx[i].A, b: r.Fx[i].B } : { k: "", a: 1, b: 1 });
  }
  if (equipped) loadDraft(equipped);

  // ---- published moves, read straight from the moves realm ----
  const RPC = "https://rpc.onyx.testnets.gno.land:443";
  const MOVES = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v3";
  async function qeval(expr) {
    const res = await fetch(RPC, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path: "vm/qeval", data: btoa(MOVES + "." + expr) } }),
    });
    const j = await res.json();
    const raw = new TextDecoder().decode(Uint8Array.from(atob(j.result.response.ResponseBase.Data), (c) => c.charCodeAt(0)));
    const m = raw.match(/^\("([\s\S]*)" string\)/);
    if (!m) throw new Error("bad reply");
    return JSON.parse(JSON.parse('"' + m[1] + '"'));
  }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  let chain = null; // null: not loaded, "busy", "error", or the list
  async function browse() {
    chain = "busy"; drawChain();
    try { chain = (await qeval("List(0, 20)")).filter((m) => !R.parseRecipe(m.recipe).err); }
    catch (e) { chain = "error"; }
    drawChain();
  }
  function drawChain() {
    const box = q('[data-l="list"]');
    if (!box) return;
    if (chain === null) box.innerHTML = "";
    else if (chain === "busy") box.innerHTML = '<div class="mv-note">Reading the chain…</div>';
    else if (chain === "error") box.innerHTML = '<div class="mv-err">Could not reach the chain. Try again.</div>';
    else if (!chain.length) box.innerHTML = '<div class="mv-note">No moves published yet. Be the first.</div>';
    else box.innerHTML = chain.map((m) => `<div class="mv-pub"><span><b>${esc(m.name)}</b> · ${(m.cd / R.TPS).toFixed(1)}s<br><code>${esc(m.recipe)}</code><small>by ${esc(m.author.slice(0, 7))}…${esc(m.author.slice(-4))}</small></span><button class="btn" data-w="take" data-r="${esc(m.recipe)}"${m.recipe === equipped ? " disabled" : ""}>${m.recipe === equipped ? "Equipped" : "Equip"}</button></div>`).join("");
  }

  function draftRecipe() {
    const fx = draft.fx.filter((e) => e.k);
    return { Name: draft.name, CD: draft.cd, Fx: fx.map((e) => ({ Kind: e.k, A: e.a, B: e.b })) };
  }
  const draftString = () => R.recipeString(draftRecipe());
  function clampFx(e) {
    if (!e.k) return;
    const [al, ah, bl, bh] = R.fxLimits[e.k];
    e.a = Math.min(ah, Math.max(al, e.a)); e.b = Math.min(bh, Math.max(bl, e.b));
  }

  let el = null;
  const q = (sel) => el.querySelector(sel);
  // build lays out the panel; it runs again only when an effect's kind changes
  function build() {
    const open = el.open;
    const rows = draft.fx.map((e, i) => {
      const L = e.k ? LABELS[e.k] : [null, null], lim = e.k ? R.fxLimits[e.k] : [0, 0, 0, 0];
      const opts = KINDS.map(([k, n]) => `<option value="${k}"${k === e.k ? " selected" : ""}>${n}</option>`).join("");
      const sl = (w, f, lo, hi, v) => f ? `<label><span data-l="${i}${w}"></span><input type="range" data-i="${i}" data-w="${w}" min="${lo}" max="${hi}" value="${v}"></label>` : "<span></span>";
      return `<div class="mv-row"><select data-i="${i}" data-w="k" aria-label="Effect ${i + 1}">${opts}</select>${sl("a", L[0], lim[0], lim[1], e.a)}${sl("b", L[1], lim[2], lim[3], e.b)}</div>`;
    }).join("");
    el.innerHTML = `<summary>Moves<span data-l="eq"></span></summary>
      <div class="mv-body">
        <div class="mv-note">Design your own special from the game's building blocks. Effects fire in order the moment you use it. Stronger effects need a longer recharge.</div>
        <label>Name<input type="text" maxlength="${R.MaxName}" data-w="name"></label>
        ${rows}
        <label><span data-l="cd"></span><input type="range" data-w="cd" min="${R.MinCD}" max="${R.MaxCD}"></label>
        <div class="mv-budget"><span data-l="need"></span><span data-l="fit"></span></div>
        <div class="mv-bar"><i></i></div>
        <div>Recipe: <code data-l="rec"></code></div>
        <div class="mv-err" data-l="err"></div>
        <div class="mv-go"><button class="btn" data-w="equip">Equip for practice</button><button class="btn" data-w="unequip">Use class special</button></div>
        <div class="mv-go"><button class="btn" data-w="publish">Publish on chain</button></div>
        <div class="mv-note">Runs with a custom move are practice, not ranked. Publishing opens the website, where your wallet signs it, and then anyone can fight with your move.</div>
        <div class="mv-chain"><div class="mv-budget"><b>From the chain</b><button class="btn mv-sm" data-w="browse">Load moves</button></div><div data-l="list"></div></div>
      </div>`;
    el.open = open;
    q('[data-w="name"]').value = draft.name;
    drawChain();
    update();
  }
  // update refreshes every label, the budget and the buttons without touching the inputs being dragged
  function update() {
    draft.fx.forEach((e, i) => {
      if (!e.k) return;
      const L = LABELS[e.k];
      for (const [w, f] of [["a", L[0]], ["b", L[1]]]) { const x = q(`[data-l="${i}${w}"]`); if (x && f) x.textContent = f(e[w]); }
    });
    const rec = draftRecipe(), cost = R.recipeCost(rec), s = draftString(), { err } = R.parseRecipe(s);
    q('[data-w="cd"]').value = draft.cd;
    q('[data-l="cd"]').textContent = "Recharge " + (draft.cd / R.TPS).toFixed(1) + "s";
    q('[data-l="need"]').textContent = "Budget: effects need " + (cost / R.TPS).toFixed(1) + "s";
    q('[data-l="fit"]').textContent = cost > R.MaxCD ? "too strong" : draft.cd < cost ? "recharge too short" : "fits";
    q(".mv-bar i").style.width = Math.min(100, 100 * cost / R.MaxCD) + "%";
    q('[data-l="rec"]').textContent = s;
    q('[data-l="err"]').textContent = err ? err.replace(/^recipe: /, "").replace(/a cooldown of at least (\d+)/, (m, n) => `a recharge of at least ${(n / R.TPS).toFixed(1)}s`) : "";
    q('[data-l="eq"]').textContent = equipped ? "Equipped: " + R.mustRecipe(equipped).Name : "Class special";
    q('[data-w="equip"]').disabled = !!err || s === equipped;
    q('[data-w="unequip"]').disabled = !equipped;
    q('[data-w="publish"]').disabled = !!err;
  }

  function onInput(ev) {
    const t = ev.target, w = t.dataset.w;
    if (!w) return;
    if (w === "name") draft.name = t.value;
    else if (w === "cd") draft.cd = +t.value;
    else {
      const e = draft.fx[+t.dataset.i];
      if (w === "k") { if (e.k === t.value) return; e.k = t.value; clampFx(e); }
      else e[w] = +t.value;
      // keep the recharge at least what the effects need
      draft.cd = Math.min(R.MaxCD, Math.max(draft.cd, R.recipeCost(draftRecipe())));
      if (w === "k") { build(); return; }
    }
    update();
  }
  function onClick(ev) {
    const w = ev.target.dataset && ev.target.dataset.w;
    if (w === "publish") { const s = draftString(); if (!R.parseRecipe(s).err) window.open("/moves?recipe=" + encodeURIComponent(s), "_blank", "noopener"); return; }
    if (w === "browse") { browse(); return; }
    if (w === "equip") { const s = draftString(); if (!R.parseRecipe(s).err) equipped = s; }
    else if (w === "unequip") equipped = "";
    else if (w === "take") { const s = ev.target.dataset.r; if (R.parseRecipe(s).err) return; equipped = s; loadDraft(s); try { localStorage.setItem("ca-move", equipped); } catch (e) {} build(); return; }
    else return;
    try { localStorage.setItem("ca-move", equipped); } catch (e) {}
    drawChain();
    update();
  }

  function mount() {
    el = document.getElementById("moves");
    if (!el) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    el.addEventListener("input", onInput);
    el.addEventListener("change", onInput);
    el.addEventListener("click", onClick);
    if (fromLink) el.open = true;
    build();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();

  // equipped: the recipe to use in place of the class special, or "".
  root.Moves = { equipped: () => equipped, recipe: () => (equipped ? R.mustRecipe(equipped) : null) };
})(window);
