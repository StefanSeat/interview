(function () {
  var D = window.BDR_DATA;
  var P = D.prospects;
  var LETTERS = [["budget", "B", "Budget"], ["authority", "A", "Authority"], ["need", "N", "Need"], ["timeline", "T", "Timeline"]];
  var LEVELS = ["Unknown", "Weak", "Partly", "Confirmed"];
  var QUESTIONS = {
    need: "Need: \"What made you look at card issuing now? What is not working with how you do it today?\"",
    authority: "Authority: \"Besides you, who would be involved in choosing a card processor? Who signs off?\"",
    timeline: "Timeline: \"When do you want cards in your customers' hands? What is driving that date?\"",
    budget: "Budget: \"Is there budget set aside for this project this year, or does it still need approval?\""
  };
  var fmtInt = function (v) { return Math.round(v).toLocaleString("en-GB"); };
  var fmtEur = function (v) { return "€" + (v >= 1e6 ? (v / 1e6).toFixed(2) + "M" : Math.round(v / 1000) + "k"); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- saved BANT edits (this browser only) ---------- */
  var KEY = "bdr-bant-v1";
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    P.forEach(function (p) { if (saved[p.id]) p.bant = saved[p.id]; });
  } catch (e) { /* storage unavailable */ }
  function persist() {
    try {
      var out = {};
      P.forEach(function (p) { out[p.id] = p.bant; });
      localStorage.setItem(KEY, JSON.stringify(out));
    } catch (e) { /* storage unavailable */ }
  }

  /* ---------- BANT rules ---------- */
  function total(p) { return p.bant.budget + p.bant.authority + p.bant.need + p.bant.timeline; }
  function known(p) { return LETTERS.filter(function (l) { return p.bant[l[0]] > 0; }).length; }
  function status(p) {
    var t = total(p), b = p.bant;
    if (known(p) === 0) return "Not qualified yet";
    if (t >= 9 && b.need >= 2 && b.authority >= 2) return "SQL ready";
    if (b.need === 1 && known(p) >= 3) return "Nurture";
    if (t >= 5) return "Keep working";
    if (known(p) >= 3) return "Nurture";
    return "Not qualified yet";
  }
  var STATUS_CLASS = { "SQL ready": "st-sql", "Keep working": "st-work", "Nurture": "st-nurture", "Not qualified yet": "st-new" };
  function nextAction(p) {
    var s = status(p);
    if (s === "SQL ready") return "Qualified. Book the first meeting with the AE this week and send the hand-off note below.";
    if (s === "Nurture") return "Not a fit right now. Move to nurture: one useful touch per month, check again in 90 days.";
    if (known(p) === 0) return p.touches ? "No conversation yet. Continue the cadence and aim for a first call." : "New account. Research the company, find the right contact and start the cadence.";
    var order = ["need", "authority", "timeline", "budget"];
    for (var i = 0; i < order.length; i++) if (p.bant[order[i]] < 2) return "Ask next. " + QUESTIONS[order[i]];
    return "Confirm the last details on the next call, then hand over.";
  }
  function handoff(p) {
    var b = p.bant;
    return [
      "HAND-OFF: " + p.company + " (" + p.id + ")",
      "To: AE, " + p.region,
      "",
      "Contact: " + p.contact,
      "Segment: " + p.segment + " | Programme: " + p.program,
      "Situation: " + p.situation,
      "Expected cards in 12 months: " + fmtInt(p.cards),
      "Source: " + p.source + " | Touches: " + p.touches,
      "",
      "BANT " + total(p) + "/12",
      "  Budget:    " + LEVELS[b.budget],
      "  Authority: " + LEVELS[b.authority],
      "  Need:      " + LEVELS[b.need],
      "  Timeline:  " + LEVELS[b.timeline],
      "",
      "Status: " + status(p),
      "Suggested next step: discovery call with AE and a payments specialist."
    ].join("\n");
  }

  /* ---------- tabs ---------- */
  var tabs = [].slice.call(document.querySelectorAll(".tab"));
  var panels = [].slice.call(document.querySelectorAll(".panel"));
  function openTab(id, scroll) {
    if (!panels.some(function (x) { return x.id === id; })) id = "desk";
    tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.tab === id)); });
    panels.forEach(function (x) { x.hidden = x.id !== id; });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    if (scroll) window.scrollTo({ top: document.querySelector(".tabs-bar").offsetTop, behavior: "smooth" });
  }
  tabs.forEach(function (t) { t.addEventListener("click", function () { openTab(t.dataset.tab, true); }); });
  [].forEach.call(document.querySelectorAll("[data-go]"), function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); openTab(el.dataset.go, true); });
  });
  window.addEventListener("hashchange", function () { openTab(location.hash.slice(1), true); });
  openTab(location.hash.slice(1) || "desk", false);

  /* ---------- prospect desk ---------- */
  var selected = null;
  var fq = document.getElementById("f-q"), fs = document.getElementById("f-status");
  var fseg = document.getElementById("f-segment"), freg = document.getElementById("f-region");
  function fillSelect(sel, values) {
    values.forEach(function (v) { var o = document.createElement("option"); o.textContent = v; sel.appendChild(o); });
  }
  fillSelect(fseg, Array.from(new Set(P.map(function (p) { return p.segment; }))).sort());
  fillSelect(freg, Array.from(new Set(P.map(function (p) { return p.region; }))).sort());

  function filtered() {
    var q = fq.value.trim().toLowerCase();
    return P.filter(function (p) {
      if (fs.value && status(p) !== fs.value) return false;
      if (fseg.value && p.segment !== fseg.value) return false;
      if (freg.value && p.region !== freg.value) return false;
      if (q && (p.company + " " + p.segment + " " + p.region + " " + p.contact + " " + p.situation).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return total(b) - total(a) || a.company.localeCompare(b.company); });
  }

  function dots(p) {
    return '<span class="bant-dots">' + LETTERS.map(function (l) {
      var v = p.bant[l[0]];
      return '<i class="l' + v + '" title="' + l[2] + ": " + LEVELS[v] + '">' + l[1] + "</i>";
    }).join("") + "</span>";
  }

  function renderStats() {
    var c = { "SQL ready": 0, "Keep working": 0, "Nurture": 0, "Not qualified yet": 0 };
    P.forEach(function (p) { c[status(p)]++; });
    var items = [
      ["Prospects", P.length, "in my territory"],
      ["SQL ready", c["SQL ready"], "hand to an AE this week"],
      ["Keep working", c["Keep working"], "one or two answers missing"],
      ["Nurture", c["Nurture"], "not a fit right now"]
    ];
    document.getElementById("desk-stats").innerHTML = items.map(function (i) {
      return '<div class="stat"><div class="l">' + i[0] + '</div><div class="v num">' + i[1] + '</div><div class="s">' + i[2] + "</div></div>";
    }).join("");
  }

  function renderTable() {
    var rows = filtered();
    document.getElementById("desk-count").textContent = rows.length + " of " + P.length + " prospects, sorted by BANT score";
    if (rows.length && !rows.some(function (p) { return p === selected; })) selected = rows[0];
    document.getElementById("p-body").innerHTML = rows.map(function (p) {
      var s = status(p);
      return '<tr data-id="' + p.id + '"' + (p === selected ? ' class="sel"' : "") + ">" +
        '<td class="co"><b>' + esc(p.company) + "</b><span>" + esc(p.contact) + "</span></td>" +
        "<td>" + dots(p) + "</td>" +
        '<td class="r num">' + total(p) + "/12</td>" +
        '<td><span class="status ' + STATUS_CLASS[s] + '">' + s + "</span></td>" +
        '<td class="stage">' + p.stage + "</td>" +
        "<td>" + esc(p.segment) + "</td></tr>";
    }).join("");
    renderDetail();
  }

  function renderDetail() {
    var el = document.getElementById("detail");
    var p = selected;
    if (!p) { el.innerHTML = '<p class="muted">No prospects match the filters.</p>'; return; }
    var s = status(p);
    el.innerHTML =
      '<div class="head"><div><h3>' + esc(p.company) + '</h3><div class="muted">' + p.id + " · " + esc(p.contact) + "</div></div>" +
      '<div class="r"><div class="score num">' + total(p) + '<span class="muted">/12</span></div><span class="status ' + STATUS_CLASS[s] + '">' + s + "</span></div></div>" +
      '<dl class="kv"><dt>Segment</dt><dd>' + esc(p.segment) + "</dd><dt>Region</dt><dd>" + esc(p.region) + "</dd>" +
      "<dt>Programme</dt><dd>" + esc(p.program) + "</dd><dt>Situation</dt><dd>" + esc(p.situation) + "</dd>" +
      "<dt>Cards / 12m</dt><dd>" + fmtInt(p.cards) + "</dd><dt>Source</dt><dd>" + esc(p.source) + "</dd>" +
      "<dt>Stage</dt><dd>" + p.stage + " · " + p.touches + " touches</dd></dl>" +
      '<div class="bant-edit">' + LETTERS.map(function (l) {
        return '<div class="bant-row"><span>' + l[2] + '</span><div class="seg" data-k="' + l[0] + '">' +
          LEVELS.map(function (name, v) {
            return '<button aria-pressed="' + (p.bant[l[0]] === v) + '" data-v="' + v + '" title="' + name + '">' + v + "</button>";
          }).join("") + "</div></div>";
      }).join("") + '<div class="muted">0 unknown · 1 weak · 2 partly · 3 confirmed. Click to update after a call.</div></div>' +
      '<div class="nba"><div class="k">Next best action</div>' + esc(nextAction(p)) + "</div>" +
      '<div class="handoff-head"><span class="k">Hand-off note for the AE</span><button class="btn btn-ghost btn-sm" id="copy-note">Copy</button></div>' +
      '<textarea id="note" readonly aria-label="Hand-off note">' + esc(handoff(p)) + "</textarea>";
  }

  document.getElementById("p-body").addEventListener("click", function (e) {
    var tr = e.target.closest("tr");
    if (!tr) return;
    selected = P.find(function (p) { return p.id === tr.dataset.id; });
    renderTable();
    if (window.innerWidth < 1000) document.getElementById("detail").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.getElementById("detail").addEventListener("click", function (e) {
    var b = e.target.closest(".seg button");
    if (b) {
      selected.bant[b.parentNode.dataset.k] = +b.dataset.v;
      persist();
      renderStats();
      renderTable();
      return;
    }
    if (e.target.id === "copy-note") {
      var t = document.getElementById("note");
      var done = function () { e.target.textContent = "Copied"; setTimeout(function () { e.target.textContent = "Copy"; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, function () { t.select(); });
      else { t.select(); document.execCommand("copy"); done(); }
    }
  });
  [fq, fs, fseg, freg].forEach(function (el) { el.addEventListener("input", renderTable); });

  document.getElementById("export").addEventListener("click", function () {
    var head = ["id", "company", "contact", "segment", "region", "situation", "stage", "budget", "authority", "need", "timeline", "bant_total", "status"];
    var lines = filtered().map(function (p) {
      return [p.id, p.company, p.contact, p.segment, p.region, p.situation, p.stage, p.bant.budget, p.bant.authority, p.bant.need, p.bant.timeline, total(p), status(p)]
        .map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(",");
    });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.join(",")].concat(lines).join("\n")], { type: "text/csv" }));
    a.download = "prospects-bant.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  renderStats();
  renderTable();

  /* ---------- KPIs ---------- */
  var W = D.weeks, last = W[W.length - 1];
  var TARGETS = { calls: 250, emails: 250, linkedin: 100, conversations: 30, booked: 8, held: 6, sql: 3, pipeline: 250000 };
  var cards = [
    ["Calls", "calls"], ["Emails", "emails"], ["LinkedIn touches", "linkedin"], ["Conversations", "conversations"],
    ["Meetings booked", "booked"], ["Meetings held", "held"], ["SQLs accepted", "sql"], ["Pipeline created", "pipeline"]
  ];
  document.getElementById("scorecard").innerHTML = cards.map(function (c) {
    var v = last[c[1]], t = TARGETS[c[1]], r = v / t, money = c[1] === "pipeline";
    return '<div class="sc"><div class="l">' + c[0] + '</div><div class="v num">' + (money ? fmtEur(v) : v) +
      " <small>/ " + (money ? fmtEur(t) : t) + "</small></div>" +
      '<div class="bar"><i class="' + (r < 1 ? "low" : "") + '" style="width:' + Math.min(100, r * 100) + '%"></i></div>' +
      '<div class="s ' + (r < 1 ? "low" : "good") + '">' + (r < 1 ? "▼ " : "▲ ") + Math.round(r * 100) + "% of target</div></div>";
  }).join("");

  var sum = function (k) { return W.reduce(function (a, w) { return a + w[k]; }, 0); };
  var touches = sum("calls") + sum("emails") + sum("linkedin");
  var steps = [["Touches", touches], ["Conversations", sum("conversations")], ["Meetings booked", sum("booked")], ["Meetings held", sum("held")], ["SQLs accepted", sum("sql")]];
  document.getElementById("funnel").innerHTML = steps.map(function (s, i) {
    // square-root scale so the small bottom steps stay visible
    var w = Math.max(3, Math.sqrt(s[1] / touches) * 100);
    var conv = i ? Math.round((s[1] / steps[i - 1][1]) * 1000) / 10 + "%" : "";
    return '<div class="fun-row"><span>' + s[0] + '</span><div class="track"><i style="width:' + w + '%"></i></div>' +
      '<span class="r"><b class="num">' + fmtInt(s[1]) + '</b><br><span class="conv">' + conv + "</span></span></div>";
  }).join("") + '<p class="muted">Blue %: conversion from the step above. Bar length uses a square-root scale.</p>';

  (function trend() {
    var box = document.getElementById("trend"), NS = "http://www.w3.org/2000/svg";
    var Wd = 520, H = 240, L = 28, B = 210, T = 16;
    var max = Math.max.apply(null, W.map(function (w) { return w.held; }).concat([TARGETS.held])) * 1.2;
    var sy = function (v) { return ((B - T) * v) / max; };
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + Wd + " " + H);
    function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
    [0, 3, 6, 9].forEach(function (t) {
      if (t > max) return;
      el("line", { x1: L, x2: Wd, y1: B - sy(t), y2: B - sy(t), class: "grid" });
      el("text", { x: L - 6, y: B - sy(t) + 4, "text-anchor": "end" }).textContent = t;
    });
    var step = (Wd - L) / W.length, bw = step * 0.55;
    var tip = document.getElementById("tooltip");
    W.forEach(function (w, i) {
      var g = el("g", { class: "row" });
      var x = L + step * i + (step - bw) / 2, h = sy(w.held), r = Math.min(4, h);
      el("rect", { x: L + step * i, y: T, width: step, height: B - T, class: "hit" }, g);
      el("path", { class: "barm", d: "M" + x + "," + B + "V" + (B - h + r) + "Q" + x + "," + (B - h) + " " + (x + r) + "," + (B - h) + "H" + (x + bw - r) + "Q" + (x + bw) + "," + (B - h) + " " + (x + bw) + "," + (B - h + r) + "V" + B + "Z" }, g);
      if (i % 2 === 0 || i === W.length - 1) el("text", { x: x + bw / 2, y: B + 18, "text-anchor": "middle" }, g).textContent = w.label;
      g.addEventListener("mousemove", function (e) {
        tip.innerHTML = "<b>Week of " + w.label + "</b><br>Booked " + w.booked + " · Held " + w.held + "<br>SQLs " + w.sql;
        tip.classList.add("show");
        tip.style.left = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8) + "px";
        tip.style.top = (e.clientY - tip.offsetHeight - 10) + "px";
      });
      g.addEventListener("mouseleave", function () { tip.classList.remove("show"); });
    });
    el("line", { x1: L, x2: Wd, y1: B - sy(TARGETS.held), y2: B - sy(TARGETS.held), class: "ref" });
    box.appendChild(svg);
  })();

  function calc() {
    var g = function (id) { return Math.max(0.0001, +document.getElementById(id).value || 0); };
    var sql = g("c-sql"), held = sql / (g("c-r1") / 100), booked = held / (g("c-r2") / 100);
    var conv = booked / (g("c-r3") / 100), tch = conv / (g("c-r4") / 100), days = g("c-days");
    var out = [
      ["Meetings held", held, "per month"], ["Meetings booked", booked, "per month"], ["Conversations", conv, "per month"],
      ["Touches", tch, "per month"], ["Touches per day", tch / days, "calls, emails and LinkedIn"]
    ];
    document.getElementById("calc-out").innerHTML = out.map(function (o) {
      return '<div><div class="l">' + o[0] + '</div><div class="v num">' + fmtInt(Math.ceil(o[1])) + '</div><div class="s">' + o[2] + "</div></div>";
    }).join("");
  }
  [].forEach.call(document.querySelectorAll(".calc-grid input"), function (i) { i.addEventListener("input", calc); });
  calc();

  /* ---------- cadence ---------- */
  var SEQ = [
    [1, "email", "Email", "Short personal email with one trigger (funding, launch, new market)"],
    [1, "li", "LinkedIn", "Connection request, no pitch"],
    [2, "call", "Call", "First call. Voicemail if no answer"],
    [4, "email", "Email", "Customer story from a similar company"],
    [6, "call", "Call", "Second call at a different time of day"],
    [8, "li", "LinkedIn", "Comment or message on something they posted"],
    [10, "email", "Email", "One insight: a common problem in their segment"],
    [12, "call", "Call", "Third call, short voicemail"],
    [15, "email", "Email", "Break-up email: close the loop politely"]
  ];
  var CH = { email: "ch-email", call: "ch-call", li: "ch-li" };
  document.getElementById("timeline").innerHTML = SEQ.map(function (s) {
    return '<div class="touch"><div class="day">Day ' + s[0] + '</div><span class="ch ' + CH[s[1]] + '">' + s[2] + "</span><p>" + s[3] + "</p></div>";
  }).join("");

  var TPL = [
    ["Day 1 · cold email", "Subject: {{Company}} cards in new markets\n\nHi {{First name}},\n\nSaw that {{Company}} is launching in {{Country}}. Congratulations.\n\nTeams in that position often find their current card processor slows them down when they enter a new market. We help fintechs and digital banks launch and run card programmes in any market, without rebuilding.\n\nWorth a 20 minute call next week to see if this is relevant?\n\nBest,\nStefan"],
    ["Day 2 · call opener", "Hi {{First name}}, it's Stefan. I know I'm calling out of the blue, can I take 30 seconds to tell you why I called, and you decide if we keep talking?\n\nI work with fintechs that issue cards. Usually they call us when they want to launch in a new country or their processor is slowing down new features. Is either of those on your radar this year?"],
    ["Day 8 · LinkedIn message", "Hi {{First name}}, enjoyed your post about {{topic}}. We work with a few {{segment}} teams on their card programmes. Happy to share what we see working for them, if useful."],
    ["Day 15 · break-up email", "Subject: Should I close your file?\n\nHi {{First name}},\n\nI haven't heard back, so I guess cards aren't a priority right now. That's fine.\n\nShould I check back in a few months, or is there someone else at {{Company}} I should talk to?\n\nThanks,\nStefan"]
  ];
  document.getElementById("templates").innerHTML = TPL.map(function (t, i) {
    return '<div class="card tpl"><div class="top"><h3>' + t[0] + '</h3><button class="btn btn-ghost btn-sm" data-tpl="' + i + '">Copy</button></div><pre>' + esc(t[1]) + "</pre></div>";
  }).join("");
  document.getElementById("templates").addEventListener("click", function (e) {
    var i = e.target.dataset.tpl;
    if (i == null || !navigator.clipboard) return;
    navigator.clipboard.writeText(TPL[i][1]).then(function () {
      e.target.textContent = "Copied";
      setTimeout(function () { e.target.textContent = "Copy"; }, 1500);
    });
  });

  /* ---------- interview prep ---------- */
  var QA = [
    ["Why do you want to be a BDR here?", "Payments is a big, growing market, and card issuing touches almost every fintech. I like a role with clear numbers where my effort shows up directly in pipeline, and I want to learn a technical product well enough to sell it."],
    ["How would you qualify a prospect?", "BANT, as on the Prospect Desk. I start with Need, because without a real problem nothing else matters. Then Authority and Timeline. Budget often comes last in a first call. I only hand over when Need and Authority are confirmed."],
    ["What KPIs would you track?", "Activity (calls, emails, LinkedIn), conversion (connect rate, conversation to meeting, show rate) and outcomes (meetings held, SQLs accepted, pipeline). If outcomes are low I check conversion first, then activity."],
    ["How do you handle rejection?", "I treat it as data. If a message gets no replies after 50 sends I change it. A clear no is better than a maybe, it frees time for the next account."],
    ["Pitch Paymentology to me in 30 seconds.", "If you want to give your customers a card, you need someone to issue and process it. Paymentology is that platform, in any market. You can launch faster, enter new countries without rebuilding, and keep control of your card programme as you grow."],
    ["A prospect says: we're happy with our current processor.", "Good, that means cards matter to you. Most teams we talk to were happy too, until they wanted to launch in a new country or add a new feature quickly. If that happens, would you want to know your options?"]
  ];
  document.getElementById("qa").innerHTML = QA.map(function (q) {
    return "<details><summary>" + esc(q[0]) + "</summary><p>" + esc(q[1]) + "</p></details>";
  }).join("");
})();
