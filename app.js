/* CPL Auction — single-page app, no build step.
   State lives in localStorage; every open tab (e.g. the projector screen) stays in sync. */
(function () {
  "use strict";

  const KEY = "cpl-auction-v1";
  const ROLES = ["Batter", "Bowler", "All-Rounder", "Wicket-Keeper"];
  const $app = document.getElementById("app");
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- state ----------
  function freshState() {
    const d = window.CPL_DEFAULTS;
    const settings = clone({ ...d.settings, increments: d.settings.increments.map((i) => ({ step: i.step, upTo: isFinite(i.upTo) ? i.upTo : null })) });
    const sets = clone(d.sets);
    const baseOf = (id) => (sets.find((s) => s.id === id) || sets[sets.length - 1]).base;
    return {
      settings,
      sets,
      teams: d.teams.map((t) => ({ id: uid(), purse: null, ...t })),
      players: d.players.map(([name, role, set], i) => ({ id: uid(), name, role, set, base: baseOf(set), status: "pool", team: null, price: null, order: i })),
      current: null,
      log: [],
      round: 1,
      undo: []
    };
  }

  let S = load();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* fall through */ }
    return freshState();
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(S));
  }
  function commit(label, fn) {
    const snap = JSON.stringify({ ...S, undo: [] });
    fn();
    S.undo = [...(S.undo || []), { label, snap }].slice(-40);
    save();
    render();
  }
  function undo() {
    const last = (S.undo || []).pop();
    if (!last) return toast("Nothing to undo");
    const rest = S.undo;
    S = JSON.parse(last.snap);
    S.undo = rest;
    save();
    render();
    toast("Undid: " + last.label);
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) { S = JSON.parse(e.newValue); render(); }
  });

  // ---------- rules ----------
  const team = (id) => S.teams.find((t) => t.id === id);
  const player = (id) => S.players.find((p) => p.id === id);
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || id;
  const purseOf = (t) => (t.purse == null || t.purse === "" ? S.settings.purse : Number(t.purse));
  const squad = (t) => S.players.filter((p) => p.status === "sold" && p.team === t.id);
  const spent = (t) => squad(t).reduce((a, p) => a + p.price, 0);
  const left = (t) => purseOf(t) - spent(t);
  const minBase = () => Math.min(...S.sets.map((s) => Number(s.base)));
  const fmt = (n) => (n == null ? "—" : Number(n).toLocaleString("en-IN")) + " " + S.settings.currency;
  function step(bid) {
    for (const i of S.settings.increments) if (i.upTo == null || bid < i.upTo) return Number(i.step);
    return 100;
  }
  // Highest bid a team may make and still afford a full minimum squad.
  function maxBid(t) {
    const count = squad(t).length;
    if (count >= S.settings.maxSquad) return 0;
    const stillNeeded = Math.max(0, S.settings.minSquad - count - 1);
    return Math.max(0, left(t) - stillNeeded * minBase());
  }
  function nextAmount() {
    const c = S.current;
    if (!c) return 0;
    return c.teamId ? c.bid + step(c.bid) : c.bid;
  }
  function bidBlock(t, amount) {
    const c = S.current;
    if (!c || c.phase !== "bidding") return "No player on the block";
    if (c.teamId === t.id) return "Already the highest bidder";
    if (squad(t).length >= S.settings.maxSquad) return "Squad full";
    if (amount > maxBid(t)) return "Over max bid (" + fmt(maxBid(t)) + ")";
    if (c.teamId && amount <= c.bid) return "Must beat " + fmt(c.bid);
    if (amount < player(c.playerId).base) return "Below base price";
    return "";
  }

  // ---------- actions ----------
  function pickNext() {
    const pool = S.players.filter((p) => p.status === "pool");
    if (!pool.length) return null;
    const mode = S.settings.order;
    if (mode === "list") return pool.sort((a, b) => a.order - b.order)[0];
    let candidates = pool;
    if (mode === "sets") {
      const rank = (p) => { const i = S.sets.findIndex((s) => s.id === p.set); return i < 0 ? 99 : i; };
      const best = Math.min(...pool.map(rank));
      candidates = pool.filter((p) => rank(p) === best);
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  function startPlayer(id) {
    if (S.current && S.current.phase === "bidding") return toast("Finish the current player first (Sold or Unsold)");
    const p = id ? player(id) : pickNext();
    if (!p) {
      const unsold = S.players.filter((x) => x.status === "unsold").length;
      return toast(unsold ? "Pool empty. Re-auction the " + unsold + " unsold players from the Players page." : "Auction complete!");
    }
    commit("bring up " + p.name, () => {
      if (p.status === "unsold") p.status = "pool";
      S.current = { playerId: p.id, bid: Number(p.base), teamId: null, history: [], phase: "bidding", endsAt: timerEnd() };
    });
    if (location.hash !== "#/auction" && location.hash !== "#/screen") location.hash = "#/auction";
  }
  const timerEnd = () => (S.settings.timerSeconds > 0 ? Date.now() + S.settings.timerSeconds * 1000 : null);
  function placeBid(teamId, amount) {
    const t = team(teamId);
    amount = Number(amount || nextAmount());
    const why = bidBlock(t, amount);
    if (why) return toast(t.short + ": " + why);
    commit(t.short + " bid " + amount, () => {
      const c = S.current;
      c.bid = amount;
      c.teamId = teamId;
      c.history.push({ teamId, amount, at: Date.now() });
      c.endsAt = timerEnd();
    });
  }
  function hammer(sold) {
    const c = S.current;
    if (!c || c.phase !== "bidding") return toast("No player on the block");
    if (sold && !c.teamId) return toast("No bids yet: mark Unsold, or take a bid first");
    const p = player(c.playerId);
    commit((sold ? "sold " : "unsold ") + p.name, () => {
      if (sold) { p.status = "sold"; p.team = c.teamId; p.price = c.bid; }
      else { p.status = "unsold"; p.team = null; p.price = null; }
      c.phase = sold ? "sold" : "unsold";
      c.endsAt = null;
      S.log.unshift({ playerId: p.id, teamId: sold ? c.teamId : null, price: sold ? c.bid : null, at: Date.now(), round: S.round });
    });
  }
  function reauction() {
    const n = S.players.filter((p) => p.status === "unsold").length;
    if (!n) return toast("No unsold players");
    commit("re-auction unsold", () => {
      S.players.forEach((p) => { if (p.status === "unsold") p.status = "pool"; });
      S.round += 1;
    });
    toast(n + " players back in the pool (round " + S.round + ")");
  }

  // ---------- CSV ----------
  function toCSV(rows) {
    return rows.map((r) => r.map((v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\n");
  }
  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()));
  }
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- ui helpers ----------
  let toastTimer;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2600);
  }
  const chip = (t) => t ? `<span class="chip" style="--c:${esc(t.color)}">${esc(t.short)}</span>` : "";
  const initials = (n) => esc(n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase());

  // ---------- views ----------
  const views = {};

  views.auction = function () {
    const c = S.current;
    const p = c && player(c.playerId);
    const lead = c && c.teamId && team(c.teamId);
    const pool = S.players.filter((x) => x.status === "pool");
    const bySet = S.sets.map((s) => ({ s, n: pool.filter((x) => x.set === s.id).length }));
    const next = nextAmount();
    const bidding = c && c.phase === "bidding";
    return `
    <section class="grid-auction">
      <div class="panel block">
        ${p ? `
        <div class="player-hero ${c.phase}">
          <div class="avatar">${initials(p.name)}</div>
          <div>
            <div class="muted small">${esc(setName(p.set))} · Round ${S.round}</div>
            <h1>${esc(p.name)}</h1>
            <div class="tags"><span class="tag">${esc(p.role)}</span><span class="tag">Base ${fmt(p.base)}</span></div>
          </div>
          ${c.phase !== "bidding" ? `<div class="stamp">${c.phase === "sold" ? "SOLD" : "UNSOLD"}</div>` : ""}
        </div>
        <div class="bid-row">
          <div>
            <div class="muted small">${c.teamId ? "Current bid" : "Opening at base"}</div>
            <div class="big-bid">${fmt(c.bid)}</div>
          </div>
          <div class="leader" style="--c:${lead ? esc(lead.color) : "transparent"}">
            ${lead ? `<div class="muted small">${c.phase === "sold" ? "Sold to" : "Leading"}</div><div class="leader-name">${esc(lead.name)}</div>` : `<div class="muted">No bids yet</div>`}
          </div>
          <div class="timer" id="timer" data-ends="${c.endsAt || ""}"></div>
        </div>
        ` : `<div class="empty"><h2>No player on the block</h2><p class="muted">Press <b>Next player</b> (or N) to start. ${pool.length} players in the pool.</p></div>`}

        <div class="controls">
          <button class="btn primary" data-act="next" ${bidding ? "disabled" : ""}>Next player <kbd>N</kbd></button>
          <button class="btn success" data-act="sold" ${bidding && c.teamId ? "" : "disabled"}>Sold <kbd>S</kbd></button>
          <button class="btn danger" data-act="unsold" ${bidding ? "" : "disabled"}>Unsold <kbd>U</kbd></button>
          <button class="btn" data-act="undo" ${(S.undo || []).length ? "" : "disabled"}>Undo <kbd>Z</kbd></button>
        </div>

        <h3>Bid for a team ${bidding ? `<span class="muted small">next bid ${fmt(next)}</span>` : ""}</h3>
        <div class="team-bids">
          ${S.teams.map((t, i) => {
            const why = bidding ? bidBlock(t, next) : "No player on the block";
            const leading = c && c.teamId === t.id;
            return `<button class="team-bid ${leading ? "leading" : ""}" style="--c:${esc(t.color)}" data-bid="${t.id}" ${why ? "disabled" : ""} title="${esc(why || "Bid " + fmt(next))}">
              <span class="tb-top">${chip(t)} <span class="tb-name">${esc(t.name)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ""}</span>
              <span class="tb-meta"><span>Left ${fmt(left(t))}</span><span>Max ${fmt(maxBid(t))}</span><span>${squad(t).length}/${S.settings.maxSquad}</span></span>
            </button>`;
          }).join("")}
        </div>
        ${bidding ? `<form class="custom-bid" id="customBid">
          <select name="team">${S.teams.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select>
          <input name="amount" type="number" min="0" step="1" placeholder="Custom amount" required>
          <button class="btn">Place bid</button>
        </form>` : ""}
      </div>

      <aside class="side">
        <div class="panel">
          <h3>Pool</h3>
          <div class="pool-sets">${bySet.map(({ s, n }) => `<div><b>${n}</b><span>${esc(s.name)}</span></div>`).join("")}</div>
          <div class="muted small">${S.players.filter((x) => x.status === "sold").length} sold · ${S.players.filter((x) => x.status === "unsold").length} unsold</div>
        </div>
        ${c && c.history.length ? `<div class="panel"><h3>Bids on this player</h3><ol class="hist">${[...c.history].reverse().map((h) => `<li>${chip(team(h.teamId))} ${fmt(h.amount)}</li>`).join("")}</ol></div>` : ""}
        <div class="panel">
          <h3>Recent results</h3>
          <ul class="log">${S.log.slice(0, 12).map((l) => { const lp = player(l.playerId); return lp ? `<li><span>${esc(lp.name)}</span>${l.teamId ? `${chip(team(l.teamId))}<b>${fmt(l.price)}</b>` : `<span class="muted">unsold</span>`}</li>` : ""; }).join("") || `<li class="muted">Nothing yet</li>`}</ul>
        </div>
      </aside>
    </section>`;
  };

  views.squads = function () {
    return `<section>
      <div class="page-head"><h2>Squads</h2><button class="btn" data-act="exportResults">Export results CSV</button></div>
      <div class="squads">${S.teams.map((t) => {
        const sq = squad(t).sort((a, b) => b.price - a.price);
        const roles = ROLES.map((r) => [r, sq.filter((p) => p.role === r).length]);
        const pct = Math.min(100, (spent(t) / purseOf(t)) * 100);
        const short = Math.max(0, S.settings.minSquad - sq.length);
        return `<div class="panel squad" style="--c:${esc(t.color)}">
          <div class="squad-head">${chip(t)}<div><h3>${esc(t.name)}</h3>${t.owner ? `<div class="muted small">Owner: ${esc(t.owner)}</div>` : ""}</div></div>
          <div class="meter"><span style="width:${pct}%"></span></div>
          <div class="squad-stats"><div><b>${fmt(left(t))}</b><span>left</span></div><div><b>${fmt(spent(t))}</b><span>spent</span></div><div><b>${sq.length}/${S.settings.maxSquad}</b><span>players</span></div><div><b>${fmt(maxBid(t))}</b><span>max bid</span></div></div>
          <div class="roles">${roles.map(([r, n]) => `<span class="tag">${esc(r)} ${n}</span>`).join("")}</div>
          ${short ? `<div class="warn small">Needs ${short} more to reach the minimum of ${S.settings.minSquad}</div>` : ""}
          <ul class="roster">${sq.map((p) => `<li><span>${esc(p.name)} <span class="muted small">${esc(p.role)}</span></span><b>${fmt(p.price)}</b></li>`).join("") || `<li class="muted">No players yet</li>`}</ul>
        </div>`;
      }).join("")}</div></section>`;
  };

  let filter = { q: "", status: "", set: "", role: "" };
  views.players = function () {
    const f = filter;
    const rows = S.players.filter((p) =>
      (!f.q || p.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.status || p.status === f.status) && (!f.set || p.set === f.set) && (!f.role || p.role === f.role)
    ).sort((a, b) => a.order - b.order);
    const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`;
    const badge = { pool: "In pool", sold: "Sold", unsold: "Unsold" };
    return `<section>
      <div class="page-head"><h2>Players <span class="muted small">${S.players.length}</span></h2>
        <div class="row">
          <button class="btn" data-act="reauction">Re-auction unsold</button>
          <label class="btn">Import CSV<input type="file" accept=".csv,text/csv" id="importCsv" hidden></label>
          <button class="btn" data-act="exportPlayers">Export CSV</button>
        </div>
      </div>
      <p class="muted small">CSV columns: <code>name,role,set,base</code>. Set is a set id (${S.sets.map((s) => esc(s.id)).join(", ")}); base is optional and defaults to the set's base price. Importing adds to the list.</p>
      <form class="panel add-player" id="addPlayer">
        <input name="name" placeholder="Player name" required>
        <select name="role">${ROLES.map((r) => opt(r, r)).join("")}</select>
        <select name="set">${S.sets.map((s) => opt(s.id, s.name)).join("")}</select>
        <input name="base" type="number" min="0" placeholder="Base (optional)">
        <button class="btn primary">Add player</button>
      </form>
      <div class="filters">
        <input id="fq" placeholder="Search…" value="${esc(f.q)}">
        <select id="fstatus">${opt("", "All statuses", f.status)}${opt("pool", "In pool", f.status)}${opt("sold", "Sold", f.status)}${opt("unsold", "Unsold", f.status)}</select>
        <select id="fset">${opt("", "All sets", f.set)}${S.sets.map((s) => opt(s.id, s.name, f.set)).join("")}</select>
        <select id="frole">${opt("", "All roles", f.role)}${ROLES.map((r) => opt(r, r, f.role)).join("")}</select>
      </div>
      <div class="panel table-wrap"><table>
        <thead><tr><th>#</th><th>Name</th><th>Role</th><th>Set</th><th>Base</th><th>Status</th><th>Team</th><th>Price</th><th></th></tr></thead>
        <tbody>${rows.map((p, i) => `<tr>
          <td class="muted">${i + 1}</td><td>${esc(p.name)}</td><td>${esc(p.role)}</td><td>${esc(setName(p.set))}</td><td>${fmt(p.base)}</td>
          <td><span class="status ${p.status}">${badge[p.status]}</span></td><td>${chip(team(p.team))}</td><td>${p.price != null ? fmt(p.price) : ""}</td>
          <td class="actions">${p.status !== "sold" ? `<button class="link" data-up="${p.id}">Auction now</button>` : `<button class="link" data-release="${p.id}">Release</button>`}<button class="link danger" data-del="${p.id}">Delete</button></td>
        </tr>`).join("") || `<tr><td colspan="9" class="muted">No players match</td></tr>`}</tbody>
      </table></div></section>`;
  };

  views.setup = function () {
    const s = S.settings;
    return `<section class="setup">
      <div class="page-head"><h2>Setup</h2></div>
      <form class="panel" id="settingsForm">
        <h3>League</h3>
        <div class="form-grid">
          <label>League name<input name="leagueName" value="${esc(s.leagueName)}"></label>
          <label>Season<input name="season" value="${esc(s.season)}"></label>
          <label>Currency label<input name="currency" value="${esc(s.currency)}"></label>
          <label>Purse per team<input name="purse" type="number" min="0" value="${s.purse}"></label>
          <label>Minimum squad<input name="minSquad" type="number" min="0" value="${s.minSquad}"></label>
          <label>Maximum squad<input name="maxSquad" type="number" min="1" value="${s.maxSquad}"></label>
          <label>Bid timer (seconds, 0 = off)<input name="timerSeconds" type="number" min="0" value="${s.timerSeconds}"></label>
          <label>Player order<select name="order">
            <option value="sets" ${s.order === "sets" ? "selected" : ""}>By set (random within set)</option>
            <option value="random" ${s.order === "random" ? "selected" : ""}>Fully random</option>
            <option value="list" ${s.order === "list" ? "selected" : ""}>List order</option>
          </select></label>
        </div>
        <h3>Bid increments</h3>
        <p class="muted small">While the bid is below "up to", it rises by "step". Leave the last "up to" empty for no limit.</p>
        <div class="inc-list">${s.increments.map((inc, i) => `<div class="row"><label>Up to<input name="incUp${i}" type="number" min="0" value="${inc.upTo ?? ""}"></label><label>Step<input name="incStep${i}" type="number" min="1" value="${inc.step}"></label></div>`).join("")}</div>
        <h3>Sets and base prices</h3>
        <div class="inc-list">${S.sets.map((st, i) => `<div class="row"><label>Id<input name="setId${i}" value="${esc(st.id)}" readonly></label><label>Name<input name="setName${i}" value="${esc(st.name)}"></label><label>Base price<input name="setBase${i}" type="number" min="0" value="${st.base}"></label></div>`).join("")}</div>
        <button class="btn primary">Save settings</button>
      </form>

      <div class="panel">
        <div class="page-head"><h3>Teams</h3><button class="btn" data-act="addTeam">Add team</button></div>
        <div class="team-edit">${S.teams.map((t) => `<form class="row team-row" data-team="${t.id}">
          <input name="color" type="color" value="${esc(t.color)}" title="Colour">
          <input name="name" value="${esc(t.name)}" placeholder="Team name" required>
          <input name="short" value="${esc(t.short)}" placeholder="Code" maxlength="4" class="w-code" required>
          <input name="owner" value="${esc(t.owner || "")}" placeholder="Owner (optional)">
          <input name="purse" type="number" min="0" value="${t.purse ?? ""}" placeholder="Purse (default ${s.purse})" class="w-num">
          <button class="btn">Save</button>
          <button class="btn danger" type="button" data-rmteam="${t.id}">Remove</button>
        </form>`).join("")}</div>
      </div>

      <div class="panel">
        <h3>Backup and reset</h3>
        <div class="row wrap">
          <button class="btn" data-act="backup">Download backup (JSON)</button>
          <label class="btn">Restore backup<input type="file" accept=".json,application/json" id="restoreJson" hidden></label>
          <button class="btn danger" data-act="resetAuction">Reset auction results</button>
          <button class="btn danger" data-act="factory">Factory reset</button>
        </div>
        <p class="muted small">Data is saved in this browser. Open the Projector in another window on the same computer to show the auction on a big screen.</p>
      </div>
    </section>`;
  };

  views.screen = function () {
    const c = S.current;
    const p = c && player(c.playerId);
    const lead = c && c.teamId && team(c.teamId);
    return `<section class="screen" style="--c:${lead ? esc(lead.color) : "#334155"}">
      <div class="screen-title">${esc(S.settings.leagueName)} <span>${esc(S.settings.season)}</span></div>
      ${p ? `<div class="screen-main ${c.phase}">
        <div class="screen-avatar">${initials(p.name)}</div>
        <div class="screen-set">${esc(setName(p.set))} · ${esc(p.role)} · Base ${fmt(p.base)}</div>
        <div class="screen-name">${esc(p.name)}</div>
        <div class="screen-bid">${fmt(c.bid)}</div>
        <div class="screen-lead">${lead ? (c.phase === "sold" ? "SOLD TO " : "") + esc(lead.name) : c.phase === "unsold" ? "UNSOLD" : "Awaiting bids"}</div>
        <div class="timer big" id="timer" data-ends="${c.endsAt || ""}"></div>
      </div>` : `<div class="screen-main"><div class="screen-name">Auction starting soon</div></div>`}
      <div class="screen-teams">${S.teams.map((t) => `<div style="--c:${esc(t.color)}" class="${c && c.teamId === t.id ? "leading" : ""}"><b>${esc(t.short)}</b><span>${fmt(left(t))}</span><small>${squad(t).length} players</small></div>`).join("")}</div>
    </section>`;
  };

  // ---------- render ----------
  function route() { return (location.hash.replace(/^#\//, "") || "auction").split("?")[0]; }
  function render() {
    const r = views[route()] ? route() : "auction";
    document.body.classList.toggle("is-screen", r === "screen");
    document.getElementById("brandName").textContent = S.settings.leagueName;
    document.title = S.settings.leagueName + (r === "screen" ? " — Live" : "");
    document.querySelectorAll(".tabs a[data-route]").forEach((a) => a.classList.toggle("active", a.dataset.route === r));
    const focused = document.activeElement && document.activeElement.id;
    $app.innerHTML = views[r]();
    if (focused === "fq") { const el = document.getElementById("fq"); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    tick();
  }
  function tick() {
    const el = document.getElementById("timer");
    if (!el) return;
    const ends = Number(el.dataset.ends);
    if (!ends) { el.textContent = ""; el.className = el.className.replace(/ ?(low|out)/g, ""); return; }
    const sec = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
    el.textContent = sec ? sec + "s" : "Time!";
    el.classList.toggle("low", sec > 0 && sec <= 5);
    el.classList.toggle("out", sec === 0);
  }
  setInterval(tick, 250);
  window.addEventListener("hashchange", render);

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.bid) return placeBid(d.bid);
    if (d.up) return startPlayer(d.up);
    if (d.del) {
      const p = player(d.del);
      if (S.current && S.current.playerId === p.id && S.current.phase === "bidding") return toast("That player is on the block");
      if (confirm("Delete " + p.name + "?")) commit("delete " + p.name, () => { S.players = S.players.filter((x) => x.id !== p.id); });
      return;
    }
    if (d.release) {
      const p = player(d.release);
      if (confirm("Release " + p.name + " back to the pool and refund the price?")) commit("release " + p.name, () => { p.status = "pool"; p.team = null; p.price = null; });
      return;
    }
    if (d.rmteam) {
      const t = team(d.rmteam);
      if (squad(t).length) return toast("Release this team's players first");
      if (confirm("Remove " + t.name + "?")) commit("remove team", () => { S.teams = S.teams.filter((x) => x.id !== t.id); });
      return;
    }
    switch (d.act) {
      case "next": return startPlayer();
      case "sold": return hammer(true);
      case "unsold": return hammer(false);
      case "undo": return undo();
      case "reauction": return reauction();
      case "addTeam": return commit("add team", () => S.teams.push({ id: uid(), name: "New Team", short: "NT", color: "#EF4444", owner: "", purse: null }));
      case "exportPlayers": return download("players.csv", toCSV([["name", "role", "set", "base", "status", "team", "price"], ...S.players.map((p) => [p.name, p.role, p.set, p.base, p.status, team(p.team)?.name || "", p.price ?? ""])]), "text/csv");
      case "exportResults": return download("results.csv", toCSV([["team", "player", "role", "set", "price"], ...S.teams.flatMap((t) => squad(t).map((p) => [t.name, p.name, p.role, setName(p.set), p.price]))]), "text/csv");
      case "backup": return download("cpl-auction-backup.json", JSON.stringify({ ...S, undo: [] }, null, 2), "application/json");
      case "resetAuction":
        if (confirm("Clear all sales and put every player back in the pool? Teams and players stay.")) commit("reset auction", () => {
          S.players.forEach((p) => { p.status = "pool"; p.team = null; p.price = null; });
          S.current = null; S.log = []; S.round = 1;
        });
        return;
      case "factory":
        if (confirm("Erase everything and load the default league?")) { S = freshState(); save(); render(); }
        return;
    }
  });

  document.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const v = Object.fromEntries(new FormData(f));
    if (f.id === "customBid") return placeBid(v.team, Number(v.amount));
    if (f.id === "addPlayer") {
      const set = S.sets.find((s) => s.id === v.set);
      commit("add " + v.name, () => S.players.push({ id: uid(), name: v.name.trim(), role: v.role, set: v.set, base: v.base ? Number(v.base) : set.base, status: "pool", team: null, price: null, order: S.players.length }));
      return toast("Added " + v.name);
    }
    if (f.id === "settingsForm") {
      const minS = Number(v.minSquad), maxS = Number(v.maxSquad);
      if (minS > maxS) return toast("Minimum squad can't be above the maximum");
      commit("settings", () => {
        Object.assign(S.settings, { leagueName: v.leagueName || "CPL Auction", season: v.season, currency: v.currency, purse: Number(v.purse), minSquad: minS, maxSquad: maxS, timerSeconds: Number(v.timerSeconds), order: v.order });
        S.settings.increments = S.settings.increments.map((inc, i) => ({ upTo: v["incUp" + i] === "" ? null : Number(v["incUp" + i]), step: Number(v["incStep" + i]) || inc.step }));
        S.sets.forEach((st, i) => {
          const oldBase = st.base;
          st.name = v["setName" + i]; st.base = Number(v["setBase" + i]);
          S.players.forEach((p) => { if (p.set === st.id && p.status !== "sold" && p.base === oldBase) p.base = st.base; });
        });
      });
      return toast("Settings saved");
    }
    if (f.dataset.team) {
      const t = team(f.dataset.team);
      commit("edit team", () => Object.assign(t, { name: v.name, short: v.short.toUpperCase(), color: v.color, owner: v.owner, purse: v.purse === "" ? null : Number(v.purse) }));
      return toast("Saved " + v.name);
    }
  });

  document.addEventListener("input", (e) => {
    const id = e.target.id;
    if (id === "fq") { filter.q = e.target.value; render(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "fstatus") { filter.status = t.value; render(); }
    if (t.id === "fset") { filter.set = t.value; render(); }
    if (t.id === "frole") { filter.role = t.value; render(); }
    if (t.id === "importCsv" && t.files[0]) {
      t.files[0].text().then((txt) => {
        let rows = parseCSV(txt);
        if (rows.length && /name/i.test(rows[0][0])) rows = rows.slice(1);
        const added = [];
        rows.forEach(([name, role, set, base]) => {
          if (!name || !name.trim()) return;
          const st = S.sets.find((s) => s.id.toLowerCase() === String(set || "").trim().toLowerCase() || s.name.toLowerCase() === String(set || "").trim().toLowerCase()) || S.sets[S.sets.length - 1];
          const r = ROLES.find((x) => x.toLowerCase() === String(role || "").trim().toLowerCase()) || "All-Rounder";
          added.push({ id: uid(), name: name.trim(), role: r, set: st.id, base: base && !isNaN(base) ? Number(base) : st.base, status: "pool", team: null, price: null, order: S.players.length + added.length });
        });
        if (!added.length) return toast("No players found in that file");
        commit("import CSV", () => S.players.push(...added));
        toast("Imported " + added.length + " players");
      });
    }
    if (t.id === "restoreJson" && t.files[0]) {
      t.files[0].text().then((txt) => {
        try {
          const data = JSON.parse(txt);
          if (!data.players || !data.teams || !data.settings) throw new Error("bad");
          S = { ...data, undo: [] }; save(); render(); toast("Backup restored");
        } catch (err) { toast("That file isn't a valid backup"); }
      });
    }
  });

  document.addEventListener("keydown", (e) => {
    if (route() !== "auction" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === "n") startPlayer();
    else if (k === "s") hammer(true);
    else if (k === "u") hammer(false);
    else if (k === "z") undo();
    else if (/^[1-9]$/.test(k) && S.teams[Number(k) - 1]) placeBid(S.teams[Number(k) - 1].id);
  });

  // ---------- theme ----------
  const themeKey = "cpl-theme";
  const applyTheme = (t) => document.documentElement.setAttribute("data-theme", t);
  applyTheme(localStorage.getItem(themeKey) || "dark");
  document.getElementById("themeBtn").addEventListener("click", () => {
    const t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem(themeKey, t); applyTheme(t);
  });

  // exposed for tests and the console
  window.CPL = { get state() { return S; }, maxBid: (id) => maxBid(team(id)), step };

  render();
})();
