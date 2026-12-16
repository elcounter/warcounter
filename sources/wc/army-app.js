  window.WC_ARMY = {UNITS, BATTLE_TRAITS, FORMATIONS, TRAITS, ARTEFACTS, PROCEDES, SPELLS, PRAYERS, LORE_NAMES};
  window.WC_IMG = Object.fromEntries(Object.entries(PHOTO_OF).map(([k, v]) => [k, IMG[v]]));
  // ---------- Outils ----------
  const PHASE = {
    hero:"var(--ph-hero)", shoot:"var(--ph-shoot)", fight:"var(--ph-fight)", charge:"var(--ph-charge)",
    passive:"var(--ph-passive);--ct:#f1eadf", end:"var(--ph-end)", defense:"var(--ph-defense)", move:"var(--ph-move)"
  };
  const CRIT_LABEL = {none:"", "2hits":"Crit (2 touches)", auto:"Crit (blessure auto)", mortal:"Crit (mortel)"};
  const PHASES = [
    {k:"deploy",      n:"Phase de déploiement",       c:"passive"},
    {k:"start",       n:"Début du tour",              c:"passive"},
    {k:"start-opp",   n:"Début du tour adverse",      c:"passive"},
    {k:"hero",        n:"Phase des héros",            c:"hero"},
    {k:"hero-opp",    n:"Phase des héros adverse",    c:"hero"},
    {k:"move",        n:"Phase de mouvement",         c:"move"},
    {k:"move-opp",    n:"Phase de mouvement adverse", c:"move"},
    {k:"shoot",       n:"Phase de tir",               c:"shoot"},
    {k:"shoot-opp",   n:"Phase de tir adverse",       c:"shoot"},
    {k:"charge",      n:"Phase de charge",            c:"charge"},
    {k:"charge-opp",  n:"Phase de charge adverse",    c:"charge"},
    {k:"fight",       n:"Phase de combat",            c:"fight"},
    {k:"fight-opp",   n:"Phase de combat adverse",    c:"fight"},
    {k:"end",         n:"Fin du tour",                c:"end"},
    {k:"end-opp",     n:"Fin du tour adverse",        c:"end"}
  ];
  const LIMITS = [1000, 2000, 3000];
  const MAX_REG = 5;
  const AQSHY = " (Fléau d'Aqshy)";

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const isMelee = w => w.range === "Mêlée";
  const byId = (arr, id) => arr.find(o => o.id === id);
  const newKey = () => Math.random().toString(36).slice(2, 9);
  const clone = o => JSON.parse(JSON.stringify(o));
  const ICON_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ---------- Factions ----------
  // Moment d'utilisation d'une aptitude BSData, déduit de son texte de timing
  function whenOf(a){
    const t = (a.t || "").toLowerCase(), out = [];
    const P = {"des héros":"hero", "de mouvement":"move", "de tir":"shoot", "de charge":"charge", "de mêlée":"fight"};
    if (t.includes("phase de déploiement")) out.push("deploy");
    if (t.includes("réaction")) {
      const r = t.split("réaction")[1];
      const k = /sort|prière|dissipation/.test(r) ? "hero" : /\btir\b/.test(r) ? "shoot" : /charge/.test(r) ? "charge"
              : /corps à corps/.test(r) ? "fight" : /mouvement|course|repli|redéploiement/.test(r) ? "move" : "";
      if (k) { if (!r.includes("l'adversaire")) out.push(k); if (!r.includes("vous avez")) out.push(k + "-opp"); }
      return out;
    }
    Object.entries(P).forEach(([fr, k]) => {
      if (t.includes("votre phase " + fr)) out.push(k);
      if (t.includes("phase " + fr + " adverse")) out.push(k + "-opp");
      if (t.includes("n'importe quelle phase " + fr)) out.push(k, k + "-opp");
    });
    if (t.includes("début du round") || t.includes("début du premier round") || t.includes("début de votre tour")) out.push("start");
    if (t.includes("début du tour adverse")) out.push("start-opp");
    if (t.includes("début de n'importe quel tour")) out.push("start", "start-opp");
    if (t.includes("fin de votre tour") || t.includes("fin du round")) out.push("end");
    if (t.includes("fin du tour adverse")) out.push("end-opp");
    if (t.includes("fin de n'importe quel tour")) out.push("end", "end-opp");
    return out;
  }
  // Photos des figurines (reprises de SpearCounter), servies depuis le site
  const PHOTO = window.WC_PHOTO || {}, PBASE = location.protocol === "file:" ? "https://elcounter.github.io/warcounter/" : "";
  const GKEYS = ["armee", "sorts", "prieres", "manifestations", "renom", "tactiques"];
  const photoOf = fid => id => {
    const P = PHOTO[fid]; if (!P) return "";
    if (P[id] && id[0] !== "_") return PBASE + P[id];
    const g = P._groups, i = GKEYS.indexOf(id);
    return g && g.length && i >= 0 ? PBASE + g[i % g.length] : "";
  };
  // Noms français officiels connus (repris de SpearCounter) ; l'anglais reste pour l'export, l'import et les recherches
  const FRN = window.WC_FRN || {};
  const nm = u => (u && (u.fr || u.en)) || "";
  const FX = {};
  UNITS.forEach(u => { u.fr = (FRN.hashut || {})[u.id] || ""; });
  FX.hashut = {id:"hashut", en:"Helsmiths of Hashut", hashut:true, units:UNITS, bt:BATTLE_TRAITS,
    formations: FORMATIONS.map(f => ({id:f.id, en:f.en, pts:0, abs:[f.ab]})),
    tables: [
      {key:"trait", title:"Trait héroïque", plural:"Traits héroïques", hero:true, items:TRAITS.map(t => ({id:t.id, en:t.en, pts:0, abs:[t.ab], aqshy:t.aqshy}))},
      {key:"artefact", title:"Artefact de pouvoir", plural:"Artefacts de pouvoir", hero:true, items:ARTEFACTS.map(t => ({id:t.id, en:t.en, pts:0, abs:[t.ab], aqshy:t.aqshy}))},
      {key:"proc", title:"Procédé Maudit", plural:"Procédés Maudits", war:true, items:PROCEDES.map(p => ({id:p.id, en:p.en, pts:p.pts, abs:[p.ab], aqshy:true}))}
    ],
    spells:[{id:"s0", en:LORE_NAMES && LORE_NAMES.spell || "Lore of Infernal Power", abs:SPELLS}],
    prayers:[{id:"p0", en:LORE_NAMES && LORE_NAMES.prayer || "Prayers of the Scorched Sect", abs:PRAYERS}],
    manifs:[],
    when: a => a.when || WHEN[a.n] || [],
    photo: photoOf("hashut")
  };
  const FIMG = window.WC_FIMG || {};
  const KNOWN = ["Traits de bataille","Formations de bataille","Traits héroïques","Artefacts de pouvoir","Sorts","Prières","Manifestations"];
  (window.WC_FAC || []).forEach(F => {
    const sec = t => F.sections.find(s => s.title === t);
    const mk = (s, p) => s ? s.items.map((it, i) => ({id:p + i, en:it.n, pts:it.pts || 0, abs:it.abs})) : [];
    const units = F.units.map(u => ({...u, fr:(FRN[F.id] || {})[u.id] || "", unique:/\bUNIQUE\b/.test(u.kw), wizard:/SORCIER/.test(u.kw), priest:/PRÊTRE/.test(u.kw),
      war:/MACHINE DE GUERRE/.test(u.kw), aqshy:/Scourge of Aqshy/.test(u.en)}));
    FX[F.id] = {id:F.id, en:F.en, units, bt:mk(sec("Traits de bataille"), "b").flatMap(i => i.abs),
      formations: mk(sec("Formations de bataille"), "f"),
      tables: [
        {key:"trait", title:"Trait héroïque", plural:"Traits héroïques", hero:true, items:mk(sec("Traits héroïques"), "t")},
        {key:"artefact", title:"Artefact de pouvoir", plural:"Artefacts de pouvoir", hero:true, items:mk(sec("Artefacts de pouvoir"), "a")},
        ...F.sections.filter(s => !KNOWN.includes(s.title)).map((s, i) => ({key:"x" + i, title:s.title, plural:s.title, items:mk(s, "x" + i + "-")}))
      ].filter(t => t.items.length),
      spells: mk(sec("Sorts"), "s"), prayers: mk(sec("Prières"), "p"), manifs: mk(sec("Manifestations"), "m"),
      when: whenOf,
      photo: photoOf(F.id)
    };
  });
  // Armées de renom : variante d'une faction (unités autorisées, traits, améliorations et domaines propres)
  const AOR = window.WC_AOR || [], FXA = {};
  AOR.forEach(a => {
    const P = FX[a.fac]; if (!P) return;
    const by = {}; P.units.forEach(u => { by[u.en] = u; });
    const units = a.units.map(([n, pts]) => by[n] && {...by[n], pts: pts || by[n].pts}).filter(Boolean)
      .concat(a.xunits.map(u => ({...u, unique:/\bUNIQUE\b/.test(u.kw), wizard:/SORCIER/.test(u.kw), priest:/PRÊTRE/.test(u.kw), war:/MACHINE DE GUERRE/.test(u.kw)})));
    const TT = {trait:["Trait héroïque","Traits héroïques",true], artefact:["Artefact de pouvoir","Artefacts de pouvoir",true]};
    FXA[a.id] = {...P, en:a.en, base:P.en, aor:a, units, bt:a.bt, formations:[],
      tables:a.tables.map(t => TT[t.key] ? {key:t.key, title:TT[t.key][0], plural:TT[t.key][1], hero:true, items:t.items} : {key:t.key, title:t.title, plural:t.title, items:t.items}).filter(t => t.items.length),
      spells:a.spells.length ? a.spells : P.spells, prayers:a.prayers.length ? a.prayers : P.prayers, manifs:a.manifs.length ? a.manifs : P.manifs};
  });
  const aorsOf = fid => AOR.filter(a => a.fac === fid && FXA[a.id]);
  // Régiments de renom (General's Handbook) : unités prises dans toutes les factions + warscrolls propres
  const ROR = (window.WC_ROR || {}).regiments || [], RORU = (window.WC_ROR || {}).units || [];
  const unitByName = n => { for (const F of Object.values(FX)) { const u = F.units.find(x => x.en === n); if (u) return u; } return RORU.find(x => x.en === n) || null; };
  const rorFor = F => ROR.filter(r => F.aor ? (r.aors || []).includes(F.aor.en) : r.facs.includes(F.id));
  const rorUnits = r => r.units.map(([n, c]) => ({u:unitByName(n), c})).filter(o => o.u);
  const rorComp = r => r.units.map(([n, c]) => (c > 1 ? c + " × " : "") + n).join(", ");
  const FAC_ORDER = Object.values(FX).sort((a, b) => a.en.localeCompare(b.en));
  const fx = l => (l && l.aor && FXA[l.aor] && FXA[l.aor].id === l.fac && FXA[l.aor]) || (l && FX[l.fac]) || FX.hashut;
  const UF = (F, id) => F.units.find(u => u.id === id);
  // Unités à 0 pt prises avec une autre (Command Corps, Shadow Queen, compagnons…) : options de l'entrée parente
  const compsOf = (F, u) => u ? F.units.filter(x => x.with === u.id) : [];
  const withComps = (F, e) => { const c = compsOf(F, UF(F, e.u)); if (c.length) e.comp = c.map(x => x.id); return e; };

  // ---------- Stockage local ----------
  const STORE = "warcounter-listes";
  function load(){
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Array.isArray(s.lists)) return s;
    } catch(e) {}
    return {lists:[], active:null};
  }
  let state = load();
  function save(){ try { localStorage.setItem(STORE, JSON.stringify(state)); } catch(e) {} if (window.WCSync) window.WCSync.dirty(); }
  const getList = id => state.lists.find(l => l.id === id);
  // Vue ouverte depuis une partie (window.WCGame.view) : liste ou faction du joueur, sans toucher à la liste active
  const GV = () => (window.WCGame && window.WCGame.view) || null;
  const catId = () => { const g = GV(); if (!g) return state.cat; const F = Object.values(FX).find(F => F.en === g.fac); return F ? F.id : ""; };
  const activeList = () => { const g = GV(); if (g) return g.list ? getList(g.list) || null : null; return getList(state.active) || null; };
  const gvBanner = (what, F) => { const g = GV(); return `<div class="banner"><span><b>${esc(g.name)}</b><br>${what} · ${esc(F.en)}</span></div>`; };

  // ---------- Calculs de liste ----------
  function entries(l){
    const F = fx(l), out = [];
    l.regiments.forEach((r, i) => {
      if (r.hero) out.push({e:r.hero, role:"hero", reg:i});
      (r.cmd || []).forEach(e => out.push({e, role:"cmd", reg:i}));
      r.units.forEach(e => out.push({e, role:"unit", reg:i}));
    });
    l.aux.forEach(e => out.push({e, role:"aux", reg:-1}));
    return out.filter(o => UF(F, o.e.u));
  }
  const tableOf = (F, key) => F.tables.find(t => t.key === key);
  const enhItem = (F, key, id) => { const t = tableOf(F, key); return t ? byId(t.items, id) : null; };
  // Améliorations portées par une entrée
  const enhOn = (l, e) => Object.entries(l.enh || {}).filter(([k, v]) => v && v.id && v.on === e.k).map(([k, v]) => ({t:tableOf(fx(l), k), x:enhItem(fx(l), k, v.id)})).filter(o => o.t && o.x);
  const entryPts = (l, e) => { const u = UF(fx(l), e.u); return u.pts * (e.reinf ? 2 : 1) + enhOn(l, e).reduce((s, o) => s + (o.x.pts || 0), 0); };
  const formOf = l => byId(fx(l).formations, l.formation);
  const auxSurcharge = l => 20 * l.aux.length * (l.aux.length - 1) / 2;
  const terrOf = l => l.terrain ? UF(fx(l), l.terrain) : null;
  const rorOf = l => l.ror ? byId(ROR, l.ror) : null;
  const listPts = l => entries(l).reduce((s, o) => s + entryPts(l, o.e), 0) + auxSurcharge(l) + ((formOf(l) || {}).pts || 0) + ((terrOf(l) || {}).pts || 0) + ((rorOf(l) || {}).pts || 0);
  const tacticAb = t => ({c:"end", t:"Fin de votre tour", n:`${t.n} (carte n°${t.card})`, when:["end"],
    x:[...(t.gen ? ["Mise en place : " + t.gen] : []), ...t.t.map(([name, cond], i) => `${TIERS[i]}, ${name} : réussie à la fin de votre tour ${cond.charAt(0).toLowerCase() + cond.slice(1)}`)]});
  const regPts = (l, r) => [r.hero, ...(r.cmd || []), ...r.units].filter(Boolean).reduce((s, e) => s + entryPts(l, e), 0);
  const drops = l => l.regiments.length + l.aux.length + (l.ror ? 1 : 0);
  const regCount = l => l.regiments.length + (l.ror ? 1 : 0);
  const sizeOf = (l, e) => UF(fx(l), e.u).size * (e.reinf ? 2 : 1);
  const holdersFor = (l, t) => entries(l).filter(o => { const u = UF(fx(l), o.e.u); return !u.unique && (t.hero ? u.hero : t.war ? u.war : true); });
  const UMANIF = window.WC_UMANIF || [];
  const lore = (l, kind) => { const L = fx(l)[kind], id = l.lore && l.lore[kind]; if (id === "") return null; return byId(L, id) || (kind === "manifs" ? byId(UMANIF, id) : null) || L[0] || null; };

  // Migration et nettoyage des références
  function normalize(l){
    if (!l.fac || !FX[l.fac]) l.fac = "hashut";
    if (!Array.isArray(l.tactics)) l.tactics = [];
    if (!l.lore) l.lore = {};
    if (l.terrain && !(UF(fx(l), l.terrain) || {}).terrain) delete l.terrain;
    if (l.aor && !(FXA[l.aor] && FXA[l.aor].id === l.fac)) delete l.aor;
    { // compagnons ajoutés comme unités séparées (avant 2.13.3) : rattachés à leur parent
      const Fc = fx(l), isC = e => e && (UF(Fc, e.u) || {}).with;
      const attach = (arr, e) => { const p = arr.find(x => x && x.u === UF(Fc, e.u).with); if (p) { p.comp = p.comp || []; if (!p.comp.includes(e.u)) p.comp.push(e.u); } };
      l.regiments.forEach(r => { const all = [r.hero, ...(r.cmd || []), ...r.units]; all.filter(isC).forEach(e => attach(all, e)); r.cmd = (r.cmd || []).filter(e => !isC(e)); r.units = r.units.filter(e => !isC(e)); if (isC(r.hero)) r.hero = null; });
      l.aux.filter(isC).forEach(e => attach(l.aux, e)); l.aux = l.aux.filter(e => !isC(e));
    }
    { // unités non autorisées (changement d'armée de renom)
      const ok = e => e && UF(fx(l), e.u);
      l.regiments.forEach(r => { if (r.hero && !ok(r.hero)) { r.hero = null; r.cmd = []; } r.cmd = (r.cmd || []).filter(ok); r.units = r.units.filter(ok); });
      l.aux = l.aux.filter(ok);
      const all = [...l.regiments.flatMap(r => [r.hero, ...(r.cmd || []), ...r.units]), ...l.aux].filter(Boolean);
      all.forEach(e => { if (e.comp) { const ids = compsOf(fx(l), UF(fx(l), e.u)).map(c => c.id); e.comp = e.comp.filter(c => ids.includes(c)); if (!e.comp.length) delete e.comp; } });
    }
    if (l.formation && !formOf(l)) l.formation = "";
    if (l.ror && !rorFor(fx(l)).some(r => r.id === l.ror)) delete l.ror;
    if (!l.enh) {
      l.enh = {};
      if (l.trait) l.enh.trait = l.trait;
      if (l.artefact) l.enh.artefact = l.artefact;
      entries(l).forEach(({e}) => { if (e.proc && !l.enh.proc) l.enh.proc = {id:e.proc, on:e.k}; });
    }
    delete l.trait; delete l.artefact;
    const F = fx(l), keys = new Set(entries(l).map(o => o.e.k));
    Object.keys(l.enh).forEach(k => {
      const v = l.enh[k];
      if (!v || !v.id || !enhItem(F, k, v.id)) { delete l.enh[k]; return; }
      if (v.on && !keys.has(v.on)) v.on = "";
    });
    entries(l).forEach(({e}) => {
      const u = UF(F, e.u);
      delete e.proc;
      if (u.size <= 1 || u.hero) delete e.reinf;
    });
  }
  state.lists.forEach(normalize);
  save();

  function validate(l){
    const F = fx(l), err = [], info = [];
    const pts = listPts(l);
    if (pts > l.limit) err.push(`Dépassement de ${pts - l.limit} pts pour une partie à ${l.limit} pts.`);
    if (!l.formation && F.formations.length) err.push("Choisis une formation de bataille.");
    if (!l.regiments.length) err.push("Ajoute le régiment du général.");
    if (regCount(l) > MAX_REG) err.push(`${MAX_REG} régiments maximum${l.ror ? ", régiment de renom compris" : ""}.`);
    l.regiments.forEach((r, i) => {
      const name = i === 0 ? "Régiment du général" : `Régiment ${i + 1}`;
      if (!r.hero) { err.push(`${name} : choisis le héros qui le commande.`); return; }
      const h = UF(F, r.hero.u), cap = i === 0 ? 4 : 3, n = (r.cmd || []).length + r.units.length;
      if (n > cap) err.push(`${name} : ${n} unités pour ${cap} maximum.`);
      if (F.hashut) {
        if (h.lead === "units" && r.cmd.length) err.push(`${name} : ${h.en} ne peut pas prendre de Commandant Hashutite.`);
        if (h.lead === "cmd-01" && r.cmd.length > 1) err.push(`${name} : 1 Commandant Hashutite maximum.`);
      }
    });
    const all = entries(l);
    F.units.filter(u => u.unique).forEach(u => { if (all.filter(o => o.e.u === u.id).length > 1) err.push(`${nm(u)} est Unique : 1 seul exemplaire.`); });
    if (rorOf(l)) rorUnits(rorOf(l)).forEach(({u}) => { if (/\bUNIQUE\b/.test(u.kw) && all.some(o => UF(F, o.e.u) && UF(F, o.e.u).en === u.en)) err.push(`${nm(u)} est Unique : il est déjà dans le régiment de renom.`); });
    Object.entries(l.enh).forEach(([k, v]) => {
      const t = tableOf(F, k); if (!t) return;
      const holder = all.find(o => o.e.k === v.on);
      if (!holder) err.push(`Choisis l'unité qui porte : ${t.title}.`);
      else if (UF(F, holder.e.u).unique) err.push(`${t.title} : une unité Unique ne peut pas porter d'amélioration.`);
    });
    all.forEach(o => { if (entryPts(l, o.e) > l.limit / 2) err.push(`${nm(UF(F, o.e.u))} coûte ${entryPts(l, o.e)} pts : une unité ne peut pas dépasser la moitié des points (${l.limit / 2} pts).`); });
    if (pts <= l.limit && l.limit - pts >= 50) info.push(`${l.limit - pts} pts non dépensés : 1 point de commandement supplémentaire au début du premier round.`);
    if (l.regiments.length) info.push(`${regCount(l)} régiment${regCount(l) > 1 ? "s" : ""}${l.ror ? " (régiment de renom compris)" : ""} : si tu en as plus que ton adversaire, tu peux relancer ton jet de priorité une fois par bataille.`);
    const aq = all.some(o => UF(F, o.e.u).aqshy) || Object.entries(l.enh).some(([k, v]) => (enhItem(F, k, v.id) || {}).aqshy);
    if (aq) info.push("Contenu Fléau d'Aqshy : jouable uniquement avec le pack de bataille du Manuel du Général 2026-27.");
    if (l.aux.length) info.push(`${l.aux.length} unité${l.aux.length > 1 ? "s" : ""} auxiliaire${l.aux.length > 1 ? "s" : ""}${auxSurcharge(l) ? ` (surcoût de ${auxSurcharge(l)} pts)` : ""} : le joueur qui en a le moins gagne 1 point de commandement supplémentaire au début de chaque round.`);
    return {err, info};
  }

  // ---------- Rendu commun ----------
  // Warscrolls de manifestations, affichés sous leur sort d'invocation
  const MANIF = window.WC_MANIF || {};
  const MI = {}; Object.values(MANIF).forEach(m => { MI[m.en.toLowerCase()] = m; });
  // sort « Summon X », ou aptitude qui fait apparaître une manifestation citée dans son texte (Avatar of Khaine, Abyssal Tendril…)
  const manifOf = a => {
    if (!a || !a.n) return [];
    if (/^Summon /.test(a.n)) { const n = a.n.slice(7).toLowerCase(), m = MI[n] || MI["the " + n]; if (m) return [m]; }
    const txt = (a.x || []).join(" ");
    return Object.values(MANIF).filter(m => m.nosum && m.en !== a.self && txt.includes(m.en) && !(a.seen && a.seen.has(m.en)) && (!a.seen || a.seen.add(m.en)));
  };
  function mSheet(m){
    const seen = new Set([m.en]);
    const st = m.stats, d = [[st.M,"Mouv."],[st.S,"Santé"],[st.Sv,"Sauv.","sv"],[st.B,"Bann."]];
    if (st.W) d.push([st.W,"Prot.","wd"]);
    return `<div class="statband"><div class="stats" style="--n:${d.length}">${d.map(([v,l,c]) => `<div><div class="disc${c ? " " + c : ""}">${esc(v)}</div><div class="l">${l}</div></div>`).join("")}</div></div>`
      + weaponBlock(m.weapons.filter(w => w.range !== "Mêlée"), true) + weaponBlock(m.weapons.filter(w => w.range === "Mêlée"), false)
      + (m.abilities.length ? `<div class="abilities">${m.abilities.map(x => abCard({...x, self:m.en, seen})).join("")}</div>` : "")
      + `<div class="kw">Mots-clés : <b>${esc(m.kw)}</b></div>`;
  }
  const mWar = a => manifOf(a).map(m => `<details class="mwar"><summary>Warscroll : ${esc(m.en)}</summary>${mSheet(m)}</details>`).join("");
  function abCard(a){
    return `<div class="ab" style="--c:${PHASE[a.c] || PHASE.passive}"><div class="ab-head"><span>${esc(a.t)}</span>${a.cast ? `<span class="cast" aria-label="Valeur de lancement ${a.cast}">${a.cast}</span>` : ""}${a.chant ? `<span class="chant" aria-label="Valeur de récitation ${a.chant}"><span>${a.chant}</span></span>` : ""}${a.cost ? `<span class="cost">${esc(a.cost)}</span>` : ""}</div>
        <div class="ab-name">${esc(a.n)}</div><div class="ab-body">${a.x.map(p => `<p>${esc(p)}</p>`).join("")}</div>${mWar(a)}</div>`;
  }
  function weaponBlock(list, ranged){
    if (!list.length) return "";
    const head = ranged ? ["Portée","A","Tou","Bles","Perf","Dég"] : ["A","Tou","Bles","Perf","Dég"];
    return `<div class="${ranged ? "ranged" : "melee"}"><h3 class="sec">${ranged ? "Armes de tir" : "Armes de mêlée"}</h3>
      <div class="colhead">${head.map(x => `<span>${x}</span>`).join("")}</div>` +
      list.map(w => {
        const vals = [w.a, w.h + "+", w.w + "+", w.r || "-", w.d];
        if (ranged) vals.unshift(w.range);
        const chips = [w.crit && w.crit !== "none" ? CRIT_LABEL[w.crit] : null, ...(w.extra || [])].filter(Boolean);
        return `<div class="weapon"><div class="wname">${esc(w.n)}</div>
          <div class="vals">${vals.map(v => `<span>${esc(v)}</span>`).join("")}</div>
          ${chips.length ? `<div class="chips">${chips.map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div>` : ""}</div>`;
      }).join("") + `</div>`;
  }
  const withPts = (a, pts, aqshy) => ({...a, n:a.n + (aqshy ? AQSHY : ""), cost: pts ? "+" + pts + " pts" : a.cost});

  // Traits de bataille : avec une liste, on retire ceux qui ne visent que des sous-factions absentes
  // (ex. HÉROS BEASTCLAW sans aucune unité BEASTCLAW dans la liste)
  const GENKW = /^(HÉROS|INFANTERIE|CAVALERIE|MONSTRE|BÊTE|MACHINE DE GUERRE|SORCIER|PRÊTRE|CHAMPION|MUSICIEN|PORTE-ÉTENDARD|UNIQUE|SEIGNEUR DE GUERRE|VOL|PROTECTION|MANIFESTATION|SORT PERSISTANT|TERRAIN DE FACTION|ORDRE|CHAOS|MORT|DESTRUCTION)\b/;
  const kwOf = u => (Array.isArray(u.kw) ? u.kw : String(u.kw || "").split(/,\s*/)).map(k => k.trim()).filter(Boolean);
  function btFor(F, units){
    const all = new Set(), have = new Set();
    F.units.forEach(u => kwOf(u).forEach(k => all.add(k)));
    units.forEach(u => kwOf(u).forEach(k => have.add(k)));
    const subs = [...all].filter(k => !/^non-|\(/.test(k) && !GENKW.test(k) && F.units.some(u => !kwOf(u).includes(k)))
      .sort((a, b) => b.length - a.length);
    return F.bt.filter(a => {
      let t = " " + (a.x || []).join(" ") + " ";
      const hit = [];
      subs.forEach(k => {
        const re = new RegExp("(^|[^\\wÀ-ÿ-])(non[ -])?" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\wÀ-ÿ])", "g");
        t = t.replace(re, (m, a1, neg) => { if (!neg) hit.push(k); return a1 + " "; });
      });
      return !hit.length || hit.some(k => have.has(k));
    });
  }

  // Ce qui est joué : liste active ou catalogue de la faction consultée
  function scope(){
    const l = activeList();
    if (!l) {
      const F = FX[catId()] || FX.hashut;
      return {l:null, F, bt:F.bt, units:F.units.slice(), formations:F.formations, tables:F.tables.map(t => ({t, items:t.items, holder:""})),
        spells:F.spells, prayers:F.prayers, manifs:F.manifs.concat(UMANIF), tactics:TACTICS, wizard:true, priest:true, holders:{}, rors:rorFor(F)};
    }
    const F = fx(l), ents = entries(l), ids = [];
    ents.forEach(o => { if (!ids.includes(o.e.u)) ids.push(o.e.u); });
    const units = ids.map(id => UF(F, id));
    if (terrOf(l) && !ids.includes(l.terrain)) units.push(terrOf(l));
    const R = rorOf(l), rc = {};
    ents.forEach(o => (o.e.comp || []).forEach(c => { rc[c] = (rc[c] || 0) + 1; if (!units.some(x => x.id === c) && UF(F, c)) units.push(UF(F, c)); }));
    if (R) rorUnits(R).forEach(({u, c}) => { rc[u.id] = (rc[u.id] || 0) + c; if (!units.some(x => x.id === u.id)) units.push(u); });
    const holders = {}, tables = [];
    F.tables.forEach(t => {
      const v = l.enh[t.key]; if (!v) return;
      const x = byId(t.items, v.id); if (!x) return;
      const o = ents.find(z => z.e.k === v.on);
      tables.push({t, items:[x], holder: o ? nm(UF(F, o.e.u)) : ""});
      if (o) (holders[o.e.u] = holders[o.e.u] || []).push({kind:t.title, x});
    });
    const f = formOf(l), m = lore(l, "manifs");
    const wizard = units.some(u => u.wizard), priest = units.some(u => u.priest);
    return {l, F, bt:btFor(F, units), units, tactics:(l.tactics || []).map(n => TACTICS.find(t => t.n === n)).filter(Boolean), formations:f ? [f] : [], tables,
      spells: wizard && lore(l, "spells") ? [lore(l, "spells")] : [], prayers: priest && lore(l, "prayers") ? [lore(l, "prayers")] : [],
      manifs: (wizard || priest) && m ? [m] : [], wizard, priest, holders,
      rors: R ? [R] : [], count: id => ents.filter(o => o.e.u === id).length + (rc[id] || 0)};
  }

  // ---------- Écran Listes ----------
  // Factions annoncées, visibles mais pas encore sélectionnables
  const FAC_SOON = [];
  const facOptions = (sel, ph) => (ph ? `<option value=""${sel ? "" : " selected"} disabled>${ph}</option>` : "") + FAC_ORDER.concat(FAC_SOON).sort((a, b) => a.en.localeCompare(b.en)).map(F => F.soon ? `<option value="" disabled>${esc(F.en)} (à venir)</option>` : `<option value="${F.id}"${F.id === sel ? " selected" : ""}>${esc(F.en)}</option>`).join("");
  function renderLists(){
    setTimeout(() => { listMsg = ""; }, 0);
    const cards = state.lists.slice().sort((a, b) => fx(a).en.localeCompare(fx(b).en) || (a.name || "").localeCompare(b.name || "")).map(l => {
      const v = validate(l), pts = listPts(l), f = formOf(l);
      return `<button type="button" class="lcard${l.id === state.active ? " on" : ""}" data-open="${esc(l.id)}">
        <span class="lc-top"><b>${esc(l.name || "Sans nom")}</b>${l.id === state.active ? `<span class="tag act">Active</span>` : ""}</span>
        <span class="lc-fac">${esc(fx(l).en)}</span>
        <span class="lc-pts${pts > l.limit ? " over" : ""}">${pts} / ${l.limit} pts</span>
        <span class="lc-sub">${f ? esc(f.en) + " · " : ""}${drops(l)} pose${drops(l) > 1 ? "s" : ""}${v.err.length ? ` · <span class="bad">${v.err.length} point${v.err.length > 1 ? "s" : ""} à corriger</span>` : ` · <span class="good">Liste valide</span>`}</span>
      </button>`;
    }).join("");
    $("lists").innerHTML = `<div class="lhead"><h2>Mes listes</h2></div>
      <div class="panel"><h3 class="sec">Nouvelle liste</h3><div class="body"><div class="row newl"><select id="new-fac" aria-label="Faction de la nouvelle liste">${facOptions(state.newFac || "", "Sélectionner une faction")}</select><button type="button" class="btn primary" id="new-list"${state.newFac ? "" : " disabled"}>Créer</button></div></div></div>
      <div class="panel"><h3 class="sec">Importer une liste</h3><div class="body">
        <textarea id="imp-text" class="imp-text" rows="6" placeholder="Colle ici ta liste au format texte (export WarCounter ou app officielle)" aria-label="Liste à importer"></textarea>
        <button type="button" class="btn primary wide" id="imp-btn">Importer ma liste</button>
      </div></div>` +
      (listMsg ? `<p class="lmsg">${esc(listMsg)}</p>` : "") +
      (cards ? `<div class="lgrid">${cards}</div>` : `<p class="hint center">Aucune liste. Crée ta première liste.</p>`) +
      `<p class="hint">Règles de construction du Manuel du Général 2026-27. Tes listes restent enregistrées sur cet appareil.</p>`;
  }
  let listMsg = "";
  // ---------- Import d'une liste au format texte ----------
  const key = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  const findBy = (arr, n, f = o => o.en) => arr.find(o => key(f(o)) === key(n));
  function parseList(txt){
    const lines = txt.split(/\r?\n/).map(x => x.trim()), warn = [];
    const first = lines.find(Boolean) || "", m = first.match(/^(.*?)\s+(\d+)\s*\/\s*(\d+)\s*pts?/i);
    const l = {id:newKey(), fac:"", name:(m ? m[1] : first) || "Liste importée", limit:m ? +m[3] : 2000, formation:"", regiments:[], aux:[], tactics:[], enh:{}, lore:{}};
    let F = null, sec = null, last = null;
    const LORE = {"spell lore":"spells", "prayer lore":"prayers", "manifestation lore":"manifs"};
    for (const raw of lines.slice(lines.indexOf(first) + 1)) {
      if (!raw) continue;
      const k = key(raw);
      if (!F) { const P = FAC_ORDER.find(x => key(x.en) === k); if (P) { F = P; l.fac = P.id; } continue; }
      if (/^(general's handbook|drops\b|created with|creee avec|cree avec|app\s*:|data\s*:)/.test(k)) continue;
      const lm = raw.match(/^(Spell Lore|Prayer Lore|Manifestation Lore)\s*[-:–]\s*(.+)$/i);
      if (lm) { const kind = LORE[key(lm[1])], x = findBy(F[kind], lm[2]) || (kind === "manifs" && findBy(UMANIF, lm[2])); if (x) l.lore[kind] = x.id; else warn.push(lm[2]); continue; }
      const tm = raw.match(/^Battle Tactic Cards?\s*:\s*(.+)$/i);
      if (tm) { tm[1].split(",").forEach(n => { const t = findBy(TACTICS, n, o => o.n); if (t) l.tactics.push(t.n); else warn.push(n.trim()); }); l.tactics = l.tactics.slice(0, 2); continue; }
      if (k === "general's regiment" || /^regiment \d+$/.test(k)) { sec = "reg"; l.regiments.push({hero:null, cmd:[], units:[]}); last = null; continue; }
      if (k === "regiment of renown") { sec = "ror"; continue; }
      if (k === "auxiliary units" || k === "auxiliaries") { sec = "aux"; continue; }
      if (k === "faction terrain") { sec = "terr"; continue; }
      if (!sec) { // formation ou armée de renom
        const a = findBy(aorsOf(F.id), raw); if (a) { l.aor = a.id; F = FXA[a.id]; continue; }
        const f = findBy(F.formations, raw); if (f) { l.formation = f.id; continue; }
        warn.push(raw); continue;
      }
      if (/^[•*-]/.test(raw)) { // puces : General, Reinforced, amélioration
        const b = raw.replace(/^[•*-]\s*/, "");
        if (sec === "ror") continue;
        if (!last) continue;
        if (key(b) === "general") continue;
        if (key(b) === "reinforced") { last.reinf = true; continue; }
        const nm = b.replace(/\s*\(\+?\d+\)\s*$/, "").replace(/^'(.*)'$/, "$1");
        const t = F.tables.find(t => findBy(t.items, nm) || findBy(t.items, "'" + nm + "'"));
        if (t) { const x = findBy(t.items, nm) || findBy(t.items, "'" + nm + "'"); l.enh[t.key] = {id:x.id, on:last.k}; } else warn.push(b);
        continue;
      }
      const um = raw.match(/^(.+?)\s*\((\d+)\)\s*$/), nm = um ? um[1] : raw;
      if (sec === "ror") { const r = findBy(ROR, nm); if (r) l.ror = r.id; else warn.push(nm); continue; }
      const u = findBy(F.units, nm);
      if (!u) { warn.push(nm); last = null; continue; }
      if (u.with) { // compagnon : option de l'entrée parente
        const pool = sec === "aux" ? l.aux : (r0 => r0 ? [r0.hero, ...r0.cmd, ...r0.units] : [])(l.regiments[l.regiments.length - 1]);
        const p = pool.filter(Boolean).reverse().find(x => x.u === u.with);
        if (p) { p.comp = p.comp || []; if (!p.comp.includes(u.id)) p.comp.push(u.id); } else warn.push(nm);
        continue;
      }
      const e = {u:u.id, k:newKey()}; last = e;
      if (sec === "terr") { l.terrain = u.id; continue; }
      if (sec === "aux") { l.aux.push(e); continue; }
      const r = l.regiments[l.regiments.length - 1];
      if (u.hero && !r.hero) r.hero = e;
      else if (u.cmd && F.hashut && r.hero) r.cmd.push(e);
      else r.units.push(e);
    }
    if (!l.regiments.length) l.regiments.push({hero:null, cmd:[], units:[]});
    return {l: F ? l : null, warn};
  }
  function importText(){
    const ta = $("imp-text"), txt = ta ? ta.value : "";
    if (!txt.trim()) { listMsg = "Colle d'abord ta liste dans le champ."; renderLists(); return; }
    const {l, warn} = parseList(txt);
    if (!l) { listMsg = "Faction non reconnue : vérifie que la ligne de faction est bien présente (ex. Helsmiths of Hashut)."; renderLists(); $("imp-text").value = txt; return; }
    normalize(l); state.lists.push(l); save();
    listMsg = `Liste « ${l.name} » importée (${entries(l).length} unité${entries(l).length > 1 ? "s" : ""}).` + (warn.length ? ` Non reconnu : ${warn.join(", ")}.` : "");
    renderLists();
  }
  $("lists").addEventListener("change", e => {
    if (e.target.id === "new-fac") { state.newFac = e.target.value; save(); const b = $("new-list"); if (b) b.disabled = !state.newFac; }
  });
  $("lists").addEventListener("click", e => {
    if (e.target.closest("#new-list")) {
      const fac = $("new-fac").value; if (!FX[fac]) return;
      const l = {id:newKey(), fac, name:"Nouvelle liste", limit:2000, formation:"", regiments:[{hero:null, cmd:[], units:[]}], aux:[], tactics:[], enh:{}, lore:{}};
      state.lists.push(l); save(); location.hash = "liste-" + l.id; return;
    }
    if (e.target.closest("#imp-btn")) { importText(); return; }
    const c = e.target.closest("[data-open]");
    if (c) location.hash = "liste-" + c.dataset.open;
  });

  // ---------- Éditeur de liste ----------
  let editing = null;
  const optList = (arr, sel, label) => arr.map(o => `<option value="${esc(o.id)}"${o.id === sel ? " selected" : ""}>${esc(label(o))}</option>`).join("");
  const unitLabel = u => `${nm(u)} (${u.pts} pts)`;

  function entRow(e, path, l){
    const F = fx(l), u = UF(F, e.u), tags = enhOn(l, e).map(o => o.x.en);
    const canReinf = !u.hero && u.size > 1;
    return `<div class="ent">
      <div class="ent-main"><div class="ent-name">${esc(nm(u))}</div>
        <div class="ent-meta">${sizeOf(l, e)} fig. · <b>${entryPts(l, e)} pts</b>${tags.map(t => ` <span class="tag gold">${esc(t)}</span>`).join("")}</div></div>
      <button type="button" class="del" data-act="del" data-path="${path}" aria-label="Retirer ${esc(nm(u))}">${ICON_X}</button>
      ${canReinf ? `<div class="ent-opts"><label class="check"><input type="checkbox" data-act="reinf" data-path="${path}"${e.reinf ? " checked" : ""}> Renforcée (+${u.pts} pts)</label></div>` : ""}
      ${compsOf(F, u).map(c => `<div class="ent-opts"><label class="check"><input type="checkbox" data-act="comp" data-path="${path}" data-c="${esc(c.id)}"${(e.comp || []).includes(c.id) ? " checked" : ""}> Avec ${esc(c.en)} (0 pt, même entrée)</label></div>`).join("")}
    </div>`;
  }

  function renderEdit(){
    const l = getList(editing);
    if (!l) { location.hash = "listes"; return; }
    normalize(l);
    const F = fx(l), pts = listPts(l), v = validate(l), pct = Math.min(100, Math.round(pts / l.limit * 100));
    const f = formOf(l), empty = !entries(l).length;
    const HEROES = F.units.filter(u => u.hero && !u.terrain && !u.with), TROOPS = F.units.filter(u => !u.hero && !u.terrain && !u.with), CMDS = F.units.filter(u => u.cmd), TERR = F.units.filter(u => u.terrain);
    const unitOpts = F.hashut ? optList(TROOPS, "", unitLabel)
      : `<optgroup label="Unités">${optList(TROOPS, "", unitLabel)}</optgroup><optgroup label="Héros (si l'option de régiment le permet)">${optList(HEROES, "", unitLabel)}</optgroup>`;
    let h = `<div class="panel"><h3 class="sec dark">Liste</h3><div class="body">
      <div><label class="lbl" for="lname">Nom de la liste</label><input type="text" id="lname" value="${esc(l.name)}" placeholder="Ex. Castigation Battery" autocomplete="off"></div>
      <div><label class="lbl" for="lfac">Faction</label>${empty ? `<select id="lfac" data-act="fac">${facOptions(l.fac)}</select>` : `<p class="facname">${esc(F.base || F.en)}</p>`}</div>
      ${aorsOf(l.fac).length ? `<div><label class="lbl" for="laor">Armée de renom</label><select id="laor" data-act="aor"><option value="">Aucune (armée standard)</option>${optList(aorsOf(l.fac), l.aor, o => o.en)}</select>
        <p class="hint">${F.aor ? `Traits de bataille, améliorations et domaines de ${esc(F.aor.en)} ; ${F.units.length} unités autorisées, pas de formation de bataille. Les unités non autorisées sont retirées de la liste.` : `${aorsOf(l.fac).length} armées de renom disponibles. Elles changent les règles de l'armée et limitent les unités autorisées.`}</p></div>` : ""}
      <div><span class="lbl">Format (3000 pts : d'un commun accord)</span><div class="seg">${LIMITS.map(x => `<button type="button" class="pick" data-act="limit" data-v="${x}" aria-pressed="${l.limit === x}">${x} pts</button>`).join("")}</div></div>
      <div class="total${pts > l.limit ? " over" : ""}"><div class="big">${pts} <span>/ ${l.limit} pts</span></div>
        <div class="meter" role="img" aria-label="${pct} % des points utilisés"><span style="width:${pct}%"></span></div>
        <div class="sub"><span>${drops(l)} pose${drops(l) > 1 ? "s" : ""}</span><span>${l.limit - pts >= 0 ? `${l.limit - pts} pts restants` : `${pts - l.limit} pts en trop`}</span></div></div>
      ${l.id === state.active ? `<p class="note gold">Liste active : le Mémo et les Phases affichent cette liste.</p>` : `<button type="button" class="btn primary" data-act="activate">Utiliser cette liste</button>`}
    </div></div>`;

    const R0 = rorOf(l), casters = entries(l).map(o => UF(F, o.e.u)).concat(R0 ? rorUnits(R0).map(x => x.u) : []).filter(Boolean);
    const has = {spells: casters.some(u => u.wizard), prayers: casters.some(u => u.priest)};
    const loreSel = (kind, label, none) => {
      const L = F[kind]; if (!L.length || !has[kind]) return "";
      const cur = lore(l, kind);
      if (L.length === 1 && !none) return `<p class="hint">${label} : ${esc(L[0].en)} (inclus d'office).</p>`;
      return `<div><label class="lbl" for="lore-${kind}">${label}</label><select id="lore-${kind}" data-act="lore" data-k="${kind}">${none ? `<option value=""${!cur ? " selected" : ""}>Aucun</option>` : ""}${optList(L, cur && cur.id, o => o.en)}</select></div>`;
    };
    h += `<div class="panel"><h3 class="sec">Formation et domaines</h3><div class="body">
      ${F.formations.length ? `<div><label class="lbl" for="formation">Formation de bataille</label><select id="formation" data-act="formation"><option value="">Choisir…</option>${optList(F.formations, l.formation, o => o.en + (o.pts ? ` (+${o.pts} pts)` : ""))}</select>
      ${f ? `<p class="hint">${esc(f.abs.map(a => a.n).join(", "))}</p>` : ""}</div>` : `<p class="hint">Pas de formation de bataille en armée de renom.</p>`}
      ${loreSel("spells", "Domaine de sorts")}${loreSel("prayers", "Domaine de prières")}
      ${!(F.spells.length && has.spells) && !(F.prayers.length && has.prayers) ? `<p class="hint">Domaines de sorts et de prières : ajoutés automatiquement dès que la liste contient un sorcier ou un prêtre.</p>` : ""}
    </div></div>`;

    l.regiments.forEach((r, i) => {
      const hu = r.hero && UF(F, r.hero.u), cap = i === 0 ? 4 : 3, n = (r.cmd || []).length + r.units.length;
      const cmdMax = !F.hashut || !hu ? 0 : hu.lead === "cmd-any" ? 99 : hu.lead === "cmd-01" ? 1 : 0;
      h += `<div class="panel"><h3 class="sec${i === 0 ? " gen" : ""}"><span>${i === 0 ? "Régiment du général" : "Régiment " + (i + 1)}</span><span class="sec-r">${regPts(l, r)} pts<button type="button" class="del light" data-act="delreg" data-i="${i}" aria-label="Supprimer ce régiment">${ICON_X}</button></span></h3><div class="body">`;
      if (r.hero) {
        h += `<div><span class="lbl">${i === 0 ? "Général" : "Héros"}</span>${entRow(r.hero, `r${i}.hero`, l)}</div>`;
      } else {
        h += `<div><label class="lbl" for="hero${i}">${i === 0 ? "Général" : "Héros"}</label><select id="hero${i}" data-act="sethero" data-i="${i}"><option value="">Choisir le héros…</option>${optList(HEROES, "", unitLabel)}</select></div>`;
      }
      if (cmdMax) {
        h += `<div><span class="lbl">Commandant${cmdMax > 1 ? "s" : ""} Hashutite${cmdMax > 1 ? "s" : ""} ${cmdMax > 1 ? "(sans limite)" : "(0-1)"}</span>${r.cmd.map((e, j) => entRow(e, `r${i}.cmd.${j}`, l)).join("")}
          ${r.cmd.length < cmdMax && n < cap ? `<select data-act="addcmd" data-i="${i}" aria-label="Ajouter un commandant"><option value="">+ Ajouter un commandant</option>${optList(CMDS, "", unitLabel)}</select>` : ""}</div>`;
      }
      h += `<div><span class="lbl">Unités <span class="cnt${n > cap ? " bad" : ""}">${n} / ${cap}</span></span>${r.units.map((e, j) => entRow(e, `r${i}.units.${j}`, l)).join("")}
        ${n < cap ? `<select data-act="addunit" data-i="${i}" aria-label="Ajouter une unité"><option value="">+ Ajouter une unité</option>${unitOpts}</select>` : ""}</div>`;
      h += `</div></div>`;
    });
    h += `<button type="button" class="btn wide" data-act="addreg"${regCount(l) >= MAX_REG ? " disabled" : ""}>+ Ajouter un régiment (${regCount(l)} / ${MAX_REG})</button>`;
    if (!F.hashut) h += `<p class="hint">Les options de régiment propres à chaque héros (warscroll) ne sont pas vérifiées : contrôle-les dans ton tome de bataille.</p>`;

    {
      const R = rorOf(l), RL = rorFor(F);
      h += `<div class="panel"><h3 class="sec"><span>Régiment de renom</span><span class="sec-r">${R ? R.pts + " pts" : "0 pts"}</span></h3><div class="body">
        <div><label class="lbl" for="ror">Régiment de renom (0-1)</label><select id="ror" data-act="ror"${!R && regCount(l) >= MAX_REG ? " disabled" : ""}><option value="">Aucun</option>${optList(RL, l.ror, o => `${o.en} (${o.pts} pts)`)}</select></div>
        ${R ? `<p class="hint"><b>Unités :</b> ${esc(rorComp(R))}</p>` : ""}
        <p class="hint">${RL.length} régiments de renom jouables avec ${esc(F.en)}. Il compte comme un régiment (${MAX_REG} maximum, régiment de renom compris) et comme une pose. Ses unités ne peuvent pas être le général ni porter d'amélioration.</p>
      </div></div>`;
    }
    if (TERR.length) {
      const tu = terrOf(l);
      h += `<div class="panel"><h3 class="sec"><span>Terrain de faction</span><span class="sec-r">${tu ? (tu.pts ? tu.pts + " pts" : "Gratuit") : "0 pts"}</span></h3><div class="body">
        <div><label class="lbl" for="terrain">Terrain de faction (0-1)</label><select id="terrain" data-act="terrain"><option value="">Aucun</option>${optList(TERR, l.terrain, o => o.en + (o.pts ? ` (+${o.pts} pts)` : " (gratuit)"))}</select></div>
        <p class="hint">Hors régiment : ne compte pas comme une pose. Le terrain est placé à l'étape « Déployer le Terrain de Faction ».</p>
      </div></div>`;
    }
    {
      const cur = lore(l, "manifs"), og = (lab, L) => L.length ? `<optgroup label="${lab}">${optList(L, cur && cur.id, o => o.en)}</optgroup>` : "";
      h += `<div class="panel"><h3 class="sec"><span>Manifestations</span></h3><div class="body">
        <div><label class="lbl" for="lore-manifs">Domaine de manifestations</label><select id="lore-manifs" data-act="lore" data-k="manifs"><option value=""${cur ? "" : " selected"}>Aucun</option>${og("Manifestations de la faction", F.manifs)}${og("Manifestations génériques", UMANIF)}</select></div>
        ${cur ? `<p class="hint">${esc(cur.abs.map(a => a.n.replace(/^Summon /, "")).join(", "))}</p>` : ""}
        <p class="hint">1 domaine de manifestations par armée : celui de ta faction ou un domaine générique. Il faut un SORCIER ou un PRÊTRE pour les invoquer.</p>
      </div></div>`;
    }
    h += `<div class="panel"><h3 class="sec"><span>Unités auxiliaires</span><span class="sec-r">${l.aux.reduce((s, e) => s + entryPts(l, e), 0) + auxSurcharge(l)} pts</span></h3><div class="body">
      ${l.aux.map((e, j) => entRow(e, `aux.${j}`, l)).join("")}
      <select data-act="addaux" aria-label="Ajouter une unité auxiliaire"><option value="">+ Ajouter une unité auxiliaire</option>${unitOpts}</select>
      ${auxSurcharge(l) ? `<p class="note">Surcoût des auxiliaires : +${auxSurcharge(l)} pts (+20, +40, +60… à partir de la deuxième).</p>` : ""}
      <p class="hint">Hors régiment : chaque unité auxiliaire compte comme une pose. À partir de la deuxième, surcoût cumulatif de 20 pts (+20, +40, +60…).</p>
    </div></div>`;

    h += `<div class="panel"><h3 class="sec">Améliorations</h3><div class="body">` + F.tables.map(t => {
      const v = l.enh[t.key], hs = holdersFor(l, t);
      const holderSel = `<select data-act="on" data-t="${t.key}" aria-label="Porteur : ${esc(t.title)}"><option value="">Porté par…</option>${hs.map(o => `<option value="${esc(o.e.k)}"${v && v.on === o.e.k ? " selected" : ""}>${esc(UF(F, o.e.u).en)}${o.role === "cmd" ? " (commandant)" : ""}</option>`).join("")}</select>`;
      return `<div><label class="lbl" for="enh-${t.key}">${esc(t.title)}</label><select id="enh-${t.key}" data-act="enh" data-t="${t.key}"><option value="">Aucun</option>${optList(t.items, v && v.id, o => o.en + (o.pts ? ` (+${o.pts} pts)` : "") + (o.aqshy && t.key !== "proc" ? AQSHY : ""))}</select>
        ${v && v.id ? holderSel : ""}</div>`;
    }).join("") + `<p class="hint">${F.hashut && !F.aor ? "1 amélioration par table : 1 trait héroïque, 1 artefact (héros non Unique) et 1 Procédé Maudit, à choisir sur une Machine de Guerre non Unique." : "1 amélioration par table, sur une unité non Unique (un même héros peut cumuler un trait et un artefact). Les tables spéciales ont leurs propres conditions : vérifie-les dans ton tome de bataille."}</p>
    </div></div>`;

    const tsel = j => `<select data-act="tactic" data-j="${j}" aria-label="Carte de tactique ${j + 1}"><option value="">Carte ${j + 1} : aucune</option>${TACTICS.filter(t => t.n === l.tactics[j] || !l.tactics.includes(t.n)).map(t => `<option value="${esc(t.n)}"${l.tactics[j] === t.n ? " selected" : ""}>n°${t.card} · ${esc(t.n)}</option>`).join("")}</select>`;
    h += `<div class="panel"><h3 class="sec">Battle Tactics</h3><div class="body">${tsel(0)}${tsel(1)}<p class="hint">Jusqu'à 2 cartes du module Battle Tactics 2026-27.</p></div></div>`;

    h += `<div class="panel"><h3 class="sec dark">Vérification</h3><div class="body">
      ${v.err.length ? `<ul class="errs">${v.err.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="ok">Liste valide.</p>`}
      ${v.info.map(x => `<p class="note">${esc(x)}</p>`).join("")}
    </div></div>`;

    h += `<div class="actions"><button type="button" class="btn primary" data-act="share">Exporter la liste (copier le texte)</button><button type="button" class="btn" data-act="dup">Dupliquer</button><button type="button" class="btn danger" data-act="dellist">Supprimer la liste</button></div>`;
    $("edit").innerHTML = h;
    $("title").textContent = l.name || "Sans nom";
  }

  function fallbackCopy(txt){
    const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch(e) {} ta.remove(); return ok;
  }
  // Liste au format texte (partage)
  // Export d'une liste au format texte des apps d'armée (copier-coller)
  function listText(l){
    const F = fx(l), f = formOf(l), out = [], tac = (l.tactics || []).filter(Boolean);
    const unit = (e, gen) => {
      const u = UF(F, e.u), r = [`${u.en} (${u.pts * (e.reinf ? 2 : 1)})`];
      if (gen) r.push(" • General");
      if (e.reinf) r.push(" • Reinforced");
      enhOn(l, e).forEach(o => r.push(` • ${o.x.en}${o.x.pts ? ` (+${o.x.pts})` : ""}`));
      (e.comp || []).forEach(c => { const x = UF(F, c); if (x) r.push(`${x.en} (0)`); });
      return r;
    };
    out.push(`${l.name || "Sans nom"} ${listPts(l)}/${l.limit} pts`, "", F.base || F.en);
    if (F.aor) out.push(F.aor.en); else if (f) out.push(f.en);
    out.push("General's Handbook 2026-27", `Drops: ${drops(l)}`);
    { const cs = entries(l).map(o => UF(F, o.e.u)).concat(rorOf(l) ? rorUnits(rorOf(l)).map(x => x.u) : []).filter(Boolean), ok = {spells: cs.some(u => u.wizard), prayers: cs.some(u => u.priest)}; ok.manifs = ok.spells || ok.prayers;
    [["spells","Spell Lore"],["prayers","Prayer Lore"],["manifs","Manifestation Lore"]].forEach(([k, lab]) => { const x = ok[k] && lore(l, k); if (x) out.push(`${lab} - ${x.en}`); }); }
    if (tac.length) out.push("", "Battle Tactic Cards: " + tac.join(", "));
    l.regiments.forEach((r, i) => {
      out.push("", i === 0 ? "General's Regiment" : `Regiment ${i}`);
      if (r.hero) out.push(...unit(r.hero, i === 0));
      r.units.forEach(e => out.push(...unit(e)));
      (r.cmd || []).forEach(e => out.push(...unit(e)));
    });
    const R = rorOf(l);
    if (R) out.push("", "Regiment of Renown", `${R.en} (${R.pts})`, ...R.units.map(([n, c]) => ` • ${c > 1 ? c + "x " : ""}${n}`));
    if (l.aux.length) { out.push("", "Auxiliary Units"); l.aux.forEach(e => out.push(...unit(e))); }
    const t = terrOf(l);
    if (t) out.push("", "Faction Terrain", `${t.en} (${t.pts || 0})`);
    out.push("", "", "Créée avec WarCounter : https://elcounter.github.io/warcounter/", `App : ${window.WC_VERSION || ""} | Données : BSData`);
    return out.join("\n");
  }


  // Résout un chemin "r0.units.2" / "r1.hero" / "aux.0"
  function resolve(l, path){
    const p = path.split(".");
    if (p[0] === "aux") return {arr:l.aux, idx:+p[1]};
    const r = l.regiments[+p[0].slice(1)];
    if (p[1] === "hero") return {reg:r};
    return {arr:r[p[1]], idx:+p[2]};
  }
  function getEntry(l, path){ const x = resolve(l, path); return x.reg ? x.reg.hero : x.arr[x.idx]; }

  function onEdit(e){
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const l = getList(editing); if (!l) return;
    const act = t.dataset.act, isSel = t.tagName === "SELECT", isChk = t.type === "checkbox";
    if (e.type === "click" && (isSel || isChk)) return;
    if (e.type === "change" && !(isSel || isChk)) return;
    const i = +t.dataset.i;
    switch (act) {
      case "limit": l.limit = +t.dataset.v; break;
      case "aor": if (t.value) l.aor = t.value; else delete l.aor; l.formation = ""; l.enh = {}; l.lore = {}; break;
      case "fac": if (!entries(l).length && FX[t.value]) { l.fac = t.value; delete l.aor; l.formation = ""; l.enh = {}; l.lore = {}; l.regiments.forEach(r => { r.cmd = []; }); } break;
      case "activate": state.active = l.id; break;
      case "formation": l.formation = t.value; break;
      case "lore": l.lore[t.dataset.k] = t.value; break;
      case "terrain": if (t.value) l.terrain = t.value; else delete l.terrain; break;
      case "sethero": if (t.value) l.regiments[i].hero = withComps(fx(l), {u:t.value, k:newKey()}); break;
      case "addcmd": if (t.value) l.regiments[i].cmd.push(withComps(fx(l), {u:t.value, k:newKey()})); break;
      case "addunit": if (t.value) l.regiments[i].units.push(withComps(fx(l), {u:t.value, k:newKey()})); break;
      case "addaux": if (t.value) l.aux.push(withComps(fx(l), {u:t.value, k:newKey()})); break;
      case "ror": if (t.value) l.ror = t.value; else delete l.ror; break;
      case "addreg": if (regCount(l) < MAX_REG) l.regiments.push({hero:null, cmd:[], units:[]}); break;
      case "delreg": l.regiments.splice(i, 1); break;
      case "del": { const x = resolve(l, t.dataset.path); if (x.reg) { x.reg.hero = null; x.reg.cmd = []; } else x.arr.splice(x.idx, 1); break; }
      case "reinf": getEntry(l, t.dataset.path).reinf = t.checked; break;
      case "comp": { const x = getEntry(l, t.dataset.path), c = t.dataset.c; x.comp = (x.comp || []).filter(y => y !== c); if (t.checked) x.comp.push(c); break; }
      case "enh": { const k = t.dataset.t; if (t.value) l.enh[k] = {id:t.value, on:(l.enh[k] && l.enh[k].on) || ""}; else delete l.enh[k]; break; }
      case "on": if (l.enh[t.dataset.t]) l.enh[t.dataset.t].on = t.value; break;
      case "tactic": { const j = +t.dataset.j; l.tactics[j] = t.value; l.tactics = l.tactics.slice(0, 2).map(x => x || ""); break; }
      case "share": {
        const txt = listText(l), done = ok => { t.textContent = ok ? "Liste copiée : colle-la où tu veux" : "Copie impossible"; setTimeout(() => { t.textContent = "Exporter la liste (copier le texte)"; }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(true), () => done(fallbackCopy(txt)));
        else done(fallbackCopy(txt));
        return;
      }
      case "dup": { const c = clone(l); c.id = newKey(); c.name = (l.name || "Liste") + " (copie)"; state.lists.push(c); save(); location.hash = "liste-" + c.id; return; }
      case "dellist": {
        if (!t.dataset.confirm) { t.dataset.confirm = "1"; t.textContent = "Confirmer la suppression"; return; }
        state.lists = state.lists.filter(x => x.id !== l.id);
        if (state.active === l.id) state.active = null;
        save(); location.hash = "listes"; return;
      }
      default: return;
    }
    normalize(l); save();
    const y = window.scrollY; renderEdit(); window.scrollTo(0, y);
  }
  $("edit").addEventListener("click", onEdit);
  $("edit").addEventListener("change", onEdit);
  $("edit").addEventListener("input", e => {
    if (e.target.id !== "lname") return;
    const l = getList(editing); if (!l) return;
    l.name = e.target.value; save();
    $("title").textContent = l.name || "Sans nom";
  });

  // ---------- Mémo ----------
  function groupsFor(s){
    const g = [{id:"armee", en:"Règles de l'armée"}];
    if (s.spells.length) g.push({id:"sorts", en:"Sorts"});
    if (s.prayers.length) g.push({id:"prieres", en:"Prières"});
    if (s.manifs.length) g.push({id:"manifestations", en:"Manifestations"});
    if (s.rors.length) g.push({id:"renom", en:s.l ? "Régiment de renom" : "Régiments de renom"});
    if (s.tactics.length) g.push({id:"tactiques", en:"Battle Tactics"});
    return g;
  }
  const fold = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let memoQ = "";
  function tile(F, id, name, army, badge, extra){
    const p = F.photo(id);
    return `<button type="button" class="unit-link${army ? " army-link" : ""}${p ? " has-photo" : ""}" data-id="${esc(id)}" data-s="${esc(fold([name].concat(extra || []).join(" ")))}"${p ? ` style="--img:url('${p}')"` : ""}>${badge ? `<span class="badge">${badge}</span>` : ""}<span>${esc(name)}</span></button>`;
  }
  function renderMemo(){
    const s = scope();
    $("memo-banner").innerHTML = s.l
      ? `<a class="banner" href="#liste-${esc(s.l.id)}"><span><b>${esc(s.l.name || "Sans nom")}</b><br>${esc(s.F.en)} · ${listPts(s.l)} / ${s.l.limit} pts${s.formations[0] ? " · " + esc(s.formations[0].en) : ""}</span><span class="banner-go">Modifier</span></a>`
      : `<div class="banner off"><span>Aucune liste active : catalogue de la faction choisie.</span><a class="banner-go" href="#listes">Listes</a></div>
         <div class="catsel"><label class="lbl" for="cat-fac">Faction consultée</label><select id="cat-fac">${facOptions(state.cat && FX[state.cat] ? s.F.id : "", "Sélectionner une faction")}</select></div>`;
    if (!s.l && !(catId() && FX[catId()])) { $("list").innerHTML = `<p class="hint center">Crée une liste ou choisis une faction pour afficher son catalogue.</p>`; return; }
    const gab = id => id === "sorts" ? s.spells.flatMap(x => x.abs) : id === "prieres" ? s.prayers.flatMap(x => x.abs) : id === "manifestations" ? s.manifs.flatMap(x => x.abs)
      : id === "tactiques" ? s.tactics.map(t => ({n:t.n})) : id === "renom" ? s.rors.flatMap(r => [{n:r.en}, {n:rorComp(r)}].concat(r.abs)) : s.bt.concat(s.formations.flatMap(f => f.abs), s.tables.flatMap(t => t.items.flatMap(x => x.abs)));
    if (GV()) $("memo-banner").innerHTML = gvBanner(s.l ? "Mémo de sa liste" : "Mémo de sa faction", s.F);
    $("memo-banner").insertAdjacentHTML("beforeend", `<input type="search" class="msearch" id="memo-q" placeholder="Rechercher une unité, une aptitude, un mot-clé…" value="${esc(memoQ)}" autocomplete="off">`);
    $("list").innerHTML = groupsFor(s).map(g => tile(s.F, g.id, g.en, true, "", gab(g.id).map(a => a.n))).join("") +
      s.units.map(u => tile(s.F, u.id, nm(u), false, s.l && s.count(u.id) > 1 ? "×" + s.count(u.id) : "", u.abilities.map(a => a.n).concat([u.kw, u.en]))).join("") +
      `<p class="nores" id="memo-none" hidden>Aucun résultat.</p>`;
    filterMemo();
  }
  function filterMemo(){
    const q = fold(memoQ).trim().split(/\s+/).filter(Boolean); let n = 0;
    document.querySelectorAll("#list .unit-link").forEach(b => { const ok = q.every(w => b.dataset.s.includes(w)); b.hidden = !ok; if (ok) n++; });
    const none = $("memo-none"); if (none) none.hidden = n > 0;
  }
  $("memo-banner").addEventListener("input", e => { if (e.target.id === "memo-q") { memoQ = e.target.value; filterMemo(); } });
  $("list").addEventListener("click", e => { const t = e.target.closest(".unit-link"); if (t) location.hash = t.dataset.id; });
  $("memo-banner").addEventListener("change", e => { if (e.target.id === "cat-fac") { state.cat = e.target.value; save(); renderMemo(); } });

  function sectionHtml(title, abilities){
    return abilities.length ? `<h3 class="sec">${esc(title)}</h3><div class="abilities">${abilities.map(abCard).join("")}</div>` : "";
  }
  const loreHtml = L => L.map(x => sectionHtml(x.en, x.abs)).join("");
  function showGroup(id){
    const s = scope(), gp = s.F.photo(id);
    let h = gp ? `<div class="hero-photo"><img src="${gp}" alt=""></div>` : "";
    if (id === "sorts") h += loreHtml(s.spells);
    else if (id === "prieres") h += loreHtml(s.prayers);
    else if (id === "manifestations") h += loreHtml(s.manifs);
    else if (id === "renom") h += s.rors.map(r => `<h3 class="sec"><span>${esc(r.en)}</span><span class="sec-r">${r.pts} pts</span></h3><p class="hint ror-comp"><b>Unités :</b> ${esc(rorComp(r))}</p>${r.abs.length ? `<div class="abilities">${r.abs.map(abCard).join("")}</div>` : `<p class="hint ror-comp">Pas d'aptitude de régiment : les règles sont sur les warscrolls.</p>`}`).join("");
    else if (id === "tactiques") h += sectionHtml(s.l ? "Tes cartes" : "Battle Tactics 2026-27", s.tactics.map(tacticAb));
    else {
      h += sectionHtml("Traits de bataille", s.bt);
      h += s.l ? sectionHtml(s.formations[0] ? "Formation : " + s.formations[0].en : "Formation", s.formations.flatMap(f => f.abs.map(a => withPts(a, f.pts))))
               : sectionHtml("Formations de bataille (1 au choix)", s.F.formations.flatMap(f => f.abs.map(a => withPts({...a, n: f.abs.length > 1 ? f.en + " : " + a.n : a.n}, f.pts))));
      s.tables.forEach(({t, items, holder}) => {
        h += sectionHtml(s.l ? `${t.title}${holder ? " : " + holder : ""}` : `${t.plural} (1 au choix)`, items.flatMap(x => x.abs.map(a => withPts(a, x.pts, x.aqshy && t.key !== "proc"))));
      });
    }
    $("unit").innerHTML = h;
  }
  function showUnit(F, u){
    const s = scope(), st = u.stats, p = F.photo(u.id);
    let h = p ? `<div class="hero-photo"><img src="${p}" alt=""></div>` : "";
    const discs = [[st.M,"Mouv."],[st.S,"Santé"],[st.C,"Contrôle"],[st.Sv,"Sauv.","sv"]];
    const wd = st.W || (/PROTECTION \((\d\+)\)/.exec(String(u.kw || "")) || [])[1];
    if (wd) discs.push([wd,"Prot.","wd"]);
    h += `<div class="statband"><div class="stats" style="--n:${discs.length}">` +
      discs.map(([v,lab,c]) => `<div><div class="disc${c ? " " + c : ""}">${esc(v)}</div><div class="l">${lab}</div></div>`).join("") + `</div>
      <p class="unit-pts">${u.size} figurine${u.size > 1 ? "s" : ""} · ${u.pts ? u.pts + " pts" : /^rr-/.test(u.id) ? "régiment de renom uniquement" : "0 pt, prise avec son héros"}${u.pts && u.size > 1 && !u.hero ? ` · renforcée : ${u.size * 2} fig., ${u.pts * 2} pts` : ""}${u.aqshy ? " · Fléau d'Aqshy" : ""}</p>${u.fr ? `<p class="unit-en">Nom anglais : ${esc(u.en)}</p>` : ""}</div>`;
    h += weaponBlock(u.weapons.filter(w => !isMelee(w)), true);
    h += weaponBlock(u.weapons.filter(isMelee), false);
    h += sectionHtml("Aptitudes", u.abilities);
    const mine = (s.holders[u.id] || []);
    if (mine.length) h += `<h3 class="sec">Améliorations de ta liste</h3><div class="abilities">${mine.map(m => `<div class="ab-wrap"><p class="who">${esc(m.kind)}</p>${m.x.abs.map(a => abCard(withPts(a, m.x.pts))).join("")}</div>`).join("")}</div>`;
    h += `<h3 class="sec">Mots-clés</h3><div class="kw">Mots-clés : <b>${esc(u.kw)}</b></div>`;
    $("unit").innerHTML = h;
  }

  // ---------- Phases ----------
  function renderPhases(){
    const s = scope(), F = s.F, src = [];
    if (!s.l && !(catId() && FX[catId()])) {
      $("phase-banner").innerHTML = `<a class="banner off" href="#listes"><span>Aucune liste active : crée ta liste, ou choisis une faction dans le Mémo.</span><span class="banner-go">Listes</span></a>`;
      $("phases").innerHTML = ""; return;
    }
    s.bt.forEach(a => src.push({who:"Trait de bataille", a}));
    s.formations.forEach(f => f.abs.forEach(a => src.push({who:"Formation " + f.en, a})));
    s.tables.forEach(({t, items, holder}) => items.forEach(x => x.abs.forEach(a => src.push({who:t.title + (holder ? " · " + holder : ""), a}))));
    s.spells.forEach(L => L.abs.forEach(a => src.push({who:"Sort · " + L.en, a})));
    s.prayers.forEach(L => L.abs.forEach(a => src.push({who:"Prière · " + L.en, a})));
    s.manifs.forEach(L => L.abs.forEach(a => src.push({who:"Manifestation · " + L.en, a})));
    if (s.l) s.rors.forEach(r => r.abs.forEach(a => src.push({who:"Régiment de renom · " + r.en, a})));
    s.tactics.forEach(t => src.push({who:"Battle Tactic", a:tacticAb(t)}));
    s.units.forEach(u => { const n = s.l ? s.count(u.id) : 1; u.abilities.forEach(a => src.push({who:nm(u) + (n > 1 ? " ×" + n : ""), a})); });
    const seen = new Set();
    $("phase-banner").innerHTML = s.l
      ? `<a class="banner" href="#liste-${esc(s.l.id)}"><span><b>${esc(s.l.name || "Sans nom")}</b><br>Phases de ta liste active · ${esc(F.en)}</span><span class="banner-go">Modifier</span></a>`
      : `<a class="banner off" href="#listes"><span>Aucune liste active : toutes les aptitudes de ${esc(F.en)} sont affichées.</span><span class="banner-go">Choisir</span></a>`;
    if (GV()) $("phase-banner").innerHTML = gvBanner(s.l ? "Phases de sa liste" : "Phases de sa faction", F);
    $("phases").innerHTML = PHASES.map(ph => {
      const items = src.filter(({who, a}) => {
        const w = a.when || F.when(a);
        if (!(w && w.length ? w : whenOf(a)).includes(ph.k)) return false;
        const key = ph.k + "|" + who + "|" + a.n;
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
      if (!items.length) return "";
      return `<details class="phase" style="--c:${PHASE[ph.c]}"><summary><span>${ph.n}</span><span class="count">${items.length}</span></summary><div class="abilities">` +
        items.map(({who, a}) => `<div class="ab-wrap"><p class="who">${esc(who)}</p>${abCard(a)}</div>`).join("") + `</div></details>`;
    }).join("");
  }

  // ---------- Navigation ----------
  const GROUPS = {armee:"Règles de l'armée", sorts:"Sorts", prieres:"Prières", manifestations:"Manifestations", renom:"Régiments de renom", tactiques:"Battle Tactics"};
  // ---------- Collection : figurines à peindre / en cours / peintes, par faction ----------
  const COLL = "warcounter-collection";
  let coll = (() => { try { return JSON.parse(localStorage.getItem(COLL)) || {}; } catch(e) { return {}; } })(), collFac = "";
  const saveColl = () => { try { localStorage.setItem(COLL, JSON.stringify(coll)); } catch(e) {} if (window.WCSync) window.WCSync.dirty(); };
  const cSum = c => c[0] + c[1] + c[2];
  function collStats(fid){
    const F = FX[fid], C = coll[fid] || {}; let a = 0, e = 0, p = 0, pts = 0;
    Object.entries(C).forEach(([id, c]) => { a += c[0]; e += c[1]; p += c[2]; const u = F && UF(F, id); if (u && u.pts) pts += Math.round(u.pts * cSum(c) / (u.size || 1)); });
    return {a, e, p, t:a + e + p, pts};
  }
  function collBar(st){
    const pc = x => st.t ? Math.round(x * 100 / st.t) : 0;
    return `<div class="cbar" role="img" aria-label="${pc(st.p)} % peintes"><span class="cp" style="width:${pc(st.p)}%"></span><span class="ce" style="width:${pc(st.e)}%"></span><span class="ca" style="width:${st.t ? 100 - pc(st.p) - pc(st.e) : 0}%"></span></div>
      <p class="cleg"><b>${pc(st.p)} %</b> peintes · <i class="dp"></i>${st.p} peinte${st.p > 1 ? "s" : ""} · <i class="de"></i>${st.e} en cours · <i class="da"></i>${st.a} à peindre${st.pts ? ` · ≈ ${st.pts} pts` : ""}</p>`;
  }
  function renderColl(){
    const facs = FAC_ORDER.filter(F => collStats(F.id).t);
    if (!collFac) collFac = (facs[0] || {}).id || "";
    let h = "";
    if (facs.length) {
      const all = facs.map(F => collStats(F.id)).reduce((x, y) => ({a:x.a + y.a, e:x.e + y.e, p:x.p + y.p, t:x.t + y.t, pts:x.pts + y.pts}));
      h += `<div class="panel"><h3 class="sec"><span>Ma collection</span><span class="sec-r">${facs.length} armée${facs.length > 1 ? "s" : ""}</span></h3><div class="body">
        <div class="ctot"><span class="clab">Total, toutes armées confondues</span>${collBar(all)}</div>
        <h4 class="csub">Par armée</h4>
        ${facs.map(F => `<button type="button" class="crow${F.id === collFac ? " on" : ""}" data-cfac="${F.id}"><span>${esc(F.en)}${(st => st.t && st.p === st.t ? `<svg class="cdone" viewBox="0 0 24 24" role="img" aria-label="Armée entièrement peinte"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>` : "")(collStats(F.id))}</span>${collBar(collStats(F.id))}</button>`).join("")}</div></div>`;
    }
    const F = FX[collFac], C = (collFac && coll[collFac]) || {};
    h += `<div class="panel"><h3 class="sec">Faction</h3><div class="body">
      <select id="coll-fac" aria-label="Faction">${facOptions(collFac, "Sélectionner une faction")}</select>`;
    if (F) {
      const ids = Object.keys(C), U = F.units.filter(u => !ids.includes(u.id) && !u.with);
      h += collBar(collStats(collFac)) + `<label class="lbl" for="coll-add">Ajouter une unité</label>
        <select id="coll-add"><option value="">Choisir…</option>${U.map(u => `<option value="${esc(u.id)}">${esc(nm(u))}${u.size > 1 ? ` (${u.size} fig.)` : ""}</option>`).join("")}</select>`;
    }
    h += `</div></div>`;
    if (F) {
      const rows = Object.entries(C).map(([id, c]) => [UF(F, id), c]).filter(([u]) => u).sort((x, y) => x[0].en.localeCompare(y[0].en));
      h += rows.length ? `<div class="panel"><h3 class="sec"><span>Unités</span><span class="sec-r">${rows.length}</span></h3><div class="body">${rows.map(([u, c]) => `
        <div class="cunit"><div class="cun"><b>${esc(nm(u))}</b><button type="button" class="del" data-cdel="${esc(u.id)}" aria-label="Retirer ${esc(nm(u))}">${ICON_X}</button></div>
          <div class="cnum">${["À peindre","En cours","Peintes"].map((lab, k) => `<div class="cst"><span>${lab}</span><div class="cstep"><button type="button" data-cu="${esc(u.id)}" data-ck="${k}" data-cd="-1" aria-label="${lab} : moins"${c[k] ? "" : " disabled"}>−</button><input type="number" min="0" inputmode="numeric" value="${c[k]}" data-cu="${esc(u.id)}" data-ck="${k}" aria-label="${lab}"><button type="button" data-cu="${esc(u.id)}" data-ck="${k}" data-cd="1" aria-label="${lab} : plus">+</button></div></div>`).join("")}</div>
          <div class="cbar sm"><span class="cp" style="width:${cSum(c) ? Math.round(c[2] * 100 / cSum(c)) : 0}%"></span><span class="ce" style="width:${cSum(c) ? Math.round(c[1] * 100 / cSum(c)) : 0}%"></span><span class="ca" style="width:${cSum(c) ? 100 - Math.round(c[2] * 100 / cSum(c)) - Math.round(c[1] * 100 / cSum(c)) : 0}%"></span></div></div>`).join("")}</div></div>`
        : `<p class="hint">Ajoute tes unités : elles arrivent « à peindre » avec leur nombre de figurines, puis répartis-les entre à peindre, en cours et peintes.</p>`;
    }
    h += `<p class="hint">Ta collection est enregistrée sur cet appareil.</p>`;
    $("coll").innerHTML = h;
  }
  $("coll").addEventListener("change", e => {
    const t = e.target;
    if (t.id === "coll-fac") { collFac = t.value; renderColl(); return; }
    if (t.dataset.cu && t.tagName === "INPUT") { coll[collFac][t.dataset.cu][+t.dataset.ck] = Math.max(0, parseInt(t.value, 10) || 0); saveColl(); renderColl(); return; }
    if (t.id === "coll-add" && t.value) { const u = UF(FX[collFac], t.value); (coll[collFac] = coll[collFac] || {})[t.value] = [u.size || 1, 0, 0]; saveColl(); renderColl(); return; }
  });
  $("coll").addEventListener("click", e => {
    const f = e.target.closest("[data-cfac]"); if (f) { collFac = f.dataset.cfac; renderColl(); return; }
    const st = e.target.closest("[data-cd]"); if (st) { const c = coll[collFac][st.dataset.cu], k = +st.dataset.ck; c[k] = Math.max(0, c[k] + +st.dataset.cd); saveColl(); renderColl(); return; }
    const d = e.target.closest("[data-cdel]"); if (d) { delete coll[collFac][d.dataset.cdel]; if (!Object.keys(coll[collFac]).length) delete coll[collFac]; saveColl(); renderColl(); }
  });
  function route(){
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === "parties" || hash === "" || hash === "accueil" || hash === "installer" || hash === "regles" || hash.startsWith("regle-")) return;
    const S = scope(), F = S.F, unit = UF(F, hash) || S.units.find(u => u.id === hash), group = hash in GROUPS;
    let view = "memo";
    if (hash === "listes") view = "lists";
    else if (hash.startsWith("liste-")) { editing = hash.slice(6); view = getList(editing) ? "edit" : "lists"; }
    else if (hash === "phases") view = "phases";
    else if (hash === "collection") view = "coll";
    else if (unit || group) view = "unit";
    ["lists","edit","memo","unit","phases","coll"].forEach(k => { $("view-" + k).hidden = k !== view; });
    $("back").hidden = !(view === "unit" || view === "edit" || view === "coll");
    const tab = view === "edit" ? "lists" : view === "unit" ? "memo" : view;
    ["lists","memo","phases"].forEach(k => { if (k === tab) $("nav-" + k).setAttribute("aria-current", "page"); else $("nav-" + k).removeAttribute("aria-current"); });
    $("title").textContent = "WarCounter";
    if (view === "lists") renderLists();
    else if (view === "edit") renderEdit();
    else if (view === "memo") renderMemo();
    else if (view === "phases") renderPhases();
    else if (view === "coll") { renderColl(); $("title").textContent = "Collection"; }
    else if (group) { showGroup(hash); $("title").textContent = GROUPS[hash]; }
    else { showUnit(F, unit); $("title").textContent = nm(unit); }
    window.scrollTo(0, 0);
  }
  $("back").addEventListener("click", () => { location.hash = !$("view-coll").hidden ? "accueil" : $("view-edit").hidden ? "memo" : "listes"; });
  window.addEventListener("hashchange", route);
  route();
