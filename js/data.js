// Demo dataset: fictional companies and contacts, generated with a fixed seed
// so every visitor sees the same numbers. Not real prospects.
(function () {
  var seed = 20261130;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function wpick(pairs) {
    var t = 0, i, r;
    for (i = 0; i < pairs.length; i++) t += pairs[i][1];
    r = rnd() * t;
    for (i = 0; i < pairs.length; i++) { r -= pairs[i][1]; if (r <= 0) return pairs[i][0]; }
    return pairs[pairs.length - 1][0];
  }

  var first = ["Nova", "Kinetic", "Orbit", "Lumen", "Vela", "Pulse", "Cobalt", "Ember", "Quanta", "Atlas",
    "Helio", "Zenith", "Flux", "Mira", "Sable", "Tidal", "Vertex", "Aster", "Nimbus", "Polar",
    "Rune", "Solace", "Tandem", "Umber", "Wren", "Yonder", "Brisk", "Corsa", "Drift", "Fable"];
  var last = ["Pay", "Bank", "Money", "Finance", "Wallet", "Card", "Ledger", "Capital", "Fi", "Remit"];
  var segments = [["Neobank", 22], ["Fintech app", 20], ["Expense management", 12], ["Crypto platform", 10],
    ["Payroll & EWA", 9], ["Remittance", 9], ["BNPL / lending", 9], ["Traditional bank", 9]];
  var regions = [["UK & Ireland", 20], ["Western Europe", 22], ["Nordics", 10], ["CEE", 14], ["Middle East", 14], ["Africa", 12], ["LatAm", 8]];
  var titles = ["Head of Payments", "Chief Product Officer", "CTO", "Head of Cards", "COO", "VP Partnerships", "CEO / Founder", "Product Manager, Cards"];
  var programs = ["Debit", "Prepaid", "Virtual cards", "Multi-currency", "Credit", "Corporate cards"];
  var situations = [["Launching first card programme", 34], ["Unhappy with current processor", 26],
    ["Expanding to new markets", 22], ["Legacy in-house processing", 10], ["Just researching", 8]];
  var sources = [["Outbound", 46], ["Inbound demo request", 14], ["Event", 14], ["LinkedIn", 16], ["Partner referral", 10]];
  var stages = [["New", 16], ["Contacted", 22], ["Connected", 14], ["Meeting booked", 14], ["Meeting held", 10], ["Nurture", 12], ["Disqualified", 6], ["SQL to AE", 6]];

  function bantFor(stage, situation, title) {
    // How much we know grows with the stage; the situation drives Need and Timeline.
    var depth = { "New": 0, "Contacted": 0.2, "Connected": 0.5, "Meeting booked": 0.7, "Meeting held": 1, "Nurture": 0.8, "Disqualified": 1, "SQL to AE": 1 }[stage];
    function lvl(base) {
      if (rnd() > depth) return 0;
      return Math.max(1, Math.min(3, Math.round(base + (rnd() - 0.5) * 1.6)));
    }
    var need = { "Launching first card programme": 3, "Unhappy with current processor": 2.6, "Expanding to new markets": 2.4, "Legacy in-house processing": 2.2, "Just researching": 1 }[situation];
    var auth = /CEO|Chief|CTO|COO|Head/.test(title) ? 2.6 : 1.6;
    var b = { budget: lvl(2), authority: lvl(auth), need: lvl(need), timeline: lvl(situation === "Just researching" ? 1 : 2.2) };
    if (stage === "SQL to AE") { b.need = 3; b.authority = Math.max(b.authority, 2); b.budget = Math.max(b.budget, 2); b.timeline = Math.max(b.timeline, 2); }
    if (stage === "Disqualified" || stage === "Nurture") { b.need = 1; b.timeline = Math.min(b.timeline || 1, 1); }
    return b;
  }

  var used = {};
  var prospects = [];
  for (var i = 0; i < 48; i++) {
    var name;
    do { name = pick(first) + pick(last); } while (used[name]);
    used[name] = 1;
    var stage = wpick(stages);
    var situation = wpick(situations);
    var title = pick(titles);
    var touches = { "New": 0, "Contacted": 1 + Math.floor(rnd() * 4), "Connected": 3 + Math.floor(rnd() * 4), "Meeting booked": 4 + Math.floor(rnd() * 4),
      "Meeting held": 5 + Math.floor(rnd() * 4), "Nurture": 5 + Math.floor(rnd() * 5), "Disqualified": 4 + Math.floor(rnd() * 4), "SQL to AE": 6 + Math.floor(rnd() * 4) }[stage];
    prospects.push({
      id: "P-" + (3100 + i),
      company: name,
      segment: wpick(segments),
      region: wpick(regions),
      contact: title,
      program: pick(programs),
      situation: situation,
      cards: [10, 25, 50, 100, 250, 500][Math.floor(rnd() * 6)] * 1000,
      source: wpick(sources),
      stage: stage,
      touches: touches,
      lastTouch: stage === "New" ? null : Math.floor(rnd() * 12),
      bant: bantFor(stage, situation, title)
    });
  }

  // 10 weeks of BDR activity for the KPI tab (one rep, fictional).
  var weeks = [];
  var start = new Date(2026, 8, 21);
  for (var w = 0; w < 10; w++) {
    var ramp = Math.min(1, 0.55 + w * 0.06);
    var calls = Math.round((150 + rnd() * 60) * ramp + 40);
    var emails = Math.round((180 + rnd() * 60) * ramp + 30);
    var linkedin = Math.round((60 + rnd() * 30) * ramp + 10);
    var conversations = Math.round(calls * (0.07 + rnd() * 0.03) + emails * (0.015 + rnd() * 0.01) + linkedin * 0.03);
    var booked = Math.max(2, Math.round(conversations * (0.2 + rnd() * 0.1)));
    var held = Math.round(booked * (0.72 + rnd() * 0.16));
    var sql = Math.max(1, Math.round(held * (0.42 + rnd() * 0.18)));
    var d = new Date(start.getTime() + w * 7 * 86400000);
    weeks.push({
      label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      calls: calls, emails: emails, linkedin: linkedin, conversations: conversations,
      booked: booked, held: held, sql: sql, pipeline: sql * (60000 + Math.round(rnd() * 50000))
    });
  }

  window.BDR_DATA = { prospects: prospects, weeks: weeks };
})();
