/* LIFE ENGINE: ULTIMATE — simulation core and interface. */
var Game = (function () {
  var SAVE = "leu-save-v1";
  var SETTINGS = "leu-settings";
  var HALL = "leu-hall";
  var state = null;
  var create = { gender: "m", seed: 1 };
  var SKILL_NAMES = {
    programming: "Программирование и ИИ",
    medicine: "Медицина и биология",
    finance: "Финансы и бизнес",
    charisma: "Харизма и риторика",
    sports: "Спорт и выносливость",
    crime: "Криминал и скрытность",
    creative: "Творчество и музыка",
    law: "Юриспруденция и политика"
  };
  var STATS = [
    ["health", "Здоровье", false],
    ["happiness", "Счастье", false],
    ["intelligence", "Интеллект", false],
    ["looks", "Внешность", false],
    ["karma", "Карма", false],
    ["stress", "Стресс", true],
    ["fame", "Слава", false]
  ];
  var BRANCH_SKILL = { it: "programming", medicine: "medicine", sports: "sports", finance: "finance", politics: "law", show: "creative", law: "law", crime: "crime" };

  function clamp(n, a, b) { n = +n || 0; if (n < a) return a; if (n > b) return b; return n; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function irand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(s) { return GFX.esc(s); }
  function hasTrait(id) { return state && state.traits.indexOf(id) >= 0; }
  function country() {
    var id = state ? state.country : "ru";
    for (var i = 0; i < WORLD.countries.length; i++) if (WORLD.countries[i].id === id) return WORLD.countries[i];
    return WORLD.countries[0];
  }
  function money(usd) {
    var c = country();
    var v = (+usd || 0) * c.fx;
    var sign = v < 0 ? "−" : "";
    var abs = Math.abs(v);
    var body = abs >= 100 ? Math.round(abs).toLocaleString("ru-RU") : (Math.round(abs * 100) / 100).toString();
    return sign + body + " " + c.symbol;
  }
  function g(male, female) { return state.gender === "f" ? female : male; }
  function fullName() { return state.name + " " + state.surname; }
  function $(id) { return document.getElementById(id); }
  function toast(text) {
    var node = document.createElement("div");
    node.className = "toast";
    node.textContent = text;
    $("toast-root").appendChild(node);
    setTimeout(function () { node.remove(); }, 3200);
  }
  function ageLabel() {
    var n = state.age;
    var word = "лет";
    if (n % 10 === 1 && n % 100 !== 11) word = "год";
    else if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20)) word = "года";
    return n + " " + word + (state.months ? " 6 мес." : "");
  }

  function genderSurname(sur, gender, pool) {
    if (pool !== "ru") return sur;
    if (gender !== "f") return sur;
    if (/[ая]$/i.test(sur)) return sur;
    return sur + "а";
  }
  function namePool(countryId) { return WORLD.namePool[countryId] || "en"; }
  function randomIdentity(countryId, gender) {
    var pool = WORLD.names[namePool(countryId)];
    var first = pick(gender === "f" ? pool.f : pool.m);
    var sur = genderSurname(pick(pool.s), gender, namePool(countryId));
    return { name: first, surname: sur };
  }

  function blank() {
    return {
      version: 1, started: true, year: 2026, age: 0, months: 0, turn: 0, seq: 10,
      name: "", surname: "", gender: "m", country: "ru",
      money: 0, trust: 0, deposit: 0, lifestyle: 1, leverage: 1,
      stats: { health: 82, happiness: 70, intelligence: 50, looks: 50, karma: 55, stress: 12, fame: 0 },
      skills: { programming: 3, medicine: 2, finance: 2, charisma: 4, sports: 4, crime: 1, creative: 3, law: 2 },
      combat: 5, traits: [], look: null,
      education: { gpa: 4, completed: [], current: null, clubs: [] },
      job: null, business: null, politics: null, prison: null,
      civil: "single", partnerId: null, heat: 0, wanted: false, fugitive: false,
      flags: {}, seen: {}, cooldowns: {}, queue: [], delayed: [],
      conditions: [], relationships: [], properties: [], vehicles: [], luxury: [], items: {},
      portfolio: [], loans: [],
      market: { history: {}, headline: "Рынок ждёт первого года." },
      log: [], achievements: [],
      counters: { charity: 0, heists: 0, jobs: 0, promos: 0, weddings: 0, births: 0, divorces: 0, arrests: 0, escapes: 0, ipos: 0, wasWanted: 0 },
      lifetime: { earned: 0, spent: 0, peak: 0 },
      dynasty: [], will: { spouse: 40, children: 50, charity: 10 },
      housing: 1, isHeir: false, dead: null, busy: false, eventLock: false, tab: "life",
      npc: {}
    };
  }

  function addMoney(n, silent) {
    n = Math.round(+n || 0);
    if (!n) return;
    state.money += n;
    if (n > 0) state.lifetime.earned += n;
    else state.lifetime.spent += -n;
    if (state.money > state.lifetime.peak) state.lifetime.peak = state.money;
    if (!silent && n >= 2500) SFX.play("cash");
  }
  function addStat(key, n) {
    if (!n) return;
    if (key === "intelligence" && n > 0 && hasTrait("prodigy")) n *= 1.5;
    if (key === "stress" && n > 0 && hasTrait("iron_will")) n *= 0.7;
    if (key === "stress" && n > 0 && hasTrait("night_owl")) n *= 0.85;
    if (key === "fame" && n > 0 && hasTrait("beautiful")) n *= 1.15;
    if (key === "health" && n < 0 && hasTrait("iron_immune")) n *= 0.75;
    if (key === "health" && n < 0 && hasTrait("fragile")) n *= 1.35;
    if (key === "karma" && n > 0 && hasTrait("empath")) n *= 1.25;
    state.stats[key] = clamp(state.stats[key] + n, 0, 100);
  }
  function addSkill(key, n) {
    if (!n || !SKILL_NAMES[key]) return;
    var m = 1;
    if (hasTrait("polymath")) m += 0.12;
    if (key === "sports" && hasTrait("athlete")) m += 0.4;
    if (key === "charisma" && hasTrait("charismatic")) m += 0.45;
    if (key === "charisma" && hasTrait("silver_tongue")) m += 0.2;
    if (key === "law" && hasTrait("silver_tongue")) m += 0.35;
    if (key === "creative" && hasTrait("creative_spark")) m += 0.4;
    if (key === "crime" && hasTrait("ruthless")) m += 0.25;
    if (key === "finance" && hasTrait("ruthless")) m += 0.15;
    if (key === "programming" && hasTrait("prodigy")) m += 0.2;
    state.skills[key] = clamp((state.skills[key] || 0) + n * m, 0, 100);
  }
  function log(text, kind) {
    state.log.push({ year: state.year, age: state.age, months: state.months, text: text, kind: kind || "info" });
    if (state.log.length > 400) state.log.shift();
  }
  function personById(id) {
    for (var i = 0; i < state.relationships.length; i++) if (state.relationships[i].id === id) return state.relationships[i];
    return null;
  }
  function partner() {
    if (!state.partnerId) return null;
    var p = personById(state.partnerId);
    if (!p || !p.alive) return null;
    return p;
  }
  function children() {
    return state.relationships.filter(function (r) { return r.role === "child" && r.alive; });
  }
  function relOf(role) {
    return state.relationships.filter(function (r) { return r.role === role && r.alive; });
  }

  function makePerson(partial) {
    state.seq += 1;
    var gender = partial.gender || (Math.random() < 0.5 ? "m" : "f");
    var idn = partial.name ? null : randomIdentity(state.country, gender);
    var person = {
      id: partial.id || ("p" + state.seq),
      role: partial.role || "friend",
      name: partial.name || idn.name,
      surname: partial.surname || (idn ? idn.surname : state.surname),
      gender: gender,
      age: partial.age == null ? 30 : partial.age,
      traits: partial.traits || [pick(["generous", "greedy", "jealous", "loyal", "toxic", "calm"])],
      job: partial.job || pick(["учитель", "водитель", "продавец", "инженер", "врач", "без постоянной работы", "музыкант", "клерк"]),
      money: partial.money == null ? irand(500, 20000) : partial.money,
      relation: partial.relation == null ? 50 : partial.relation,
      alive: partial.alive !== false,
      appearance: partial.appearance || GFX.randomLook(partial.seed || state.seq * 17, gender, partial.age || 30)
    };
    state.relationships.push(person);
    return person;
  }

  function traitById(id) {
    for (var i = 0; i < WORLD.traits.length; i++) if (WORLD.traits[i].id === id) return WORLD.traits[i];
    return { id: id, name: id, desc: "" };
  }
  function diseaseById(id) {
    for (var i = 0; i < WORLD.diseases.length; i++) if (WORLD.diseases[i].id === id) return WORLD.diseases[i];
    return null;
  }
  function rankById(id) {
    for (var b = 0; b < CAREERS.branches.length; b++) {
      var ranks = CAREERS.branches[b].ranks;
      for (var i = 0; i < ranks.length; i++) if (ranks[i].id === id) return ranks[i];
    }
    return null;
  }
  function branchById(id) {
    for (var i = 0; i < CAREERS.branches.length; i++) if (CAREERS.branches[i].id === id) return CAREERS.branches[i];
    return null;
  }
  function eduById(id) {
    for (var i = 0; i < CAREERS.educations.length; i++) if (CAREERS.educations[i].id === id) return CAREERS.educations[i];
    return null;
  }
  function eventById(id) {
    for (var i = 0; i < WORLD.events.length; i++) if (WORLD.events[i].id === id) return WORLD.events[i];
    return null;
  }
  function propDef(id) {
    for (var i = 0; i < WORLD.properties.length; i++) if (WORLD.properties[i].id === id) return WORLD.properties[i];
    return null;
  }
  function vehDef(id) {
    for (var i = 0; i < WORLD.vehicles.length; i++) if (WORLD.vehicles[i].id === id) return WORLD.vehicles[i];
    return null;
  }

  function outfitOf() {
    if (state.prison) return "prison";
    if (state.age < 4) return "baby";
    if (state.age < 13) return "kid";
    if (!state.job) return state.age < 20 ? "hoodie" : (state.stats.fame > 75 ? "stage" : "casual");
    var b = state.job.branch;
    var id = state.job.rank;
    if (b === "medicine") return "coat";
    if (b === "sports") return "jersey";
    if (b === "it") return "hoodie";
    if (b === "crime") return "blacksuit";
    if (b === "show") return "stage";
    if (b === "finance") return "suit";
    if (b === "politics") return (id === "pol_president" || id === "pol_pm") ? "royal" : "suit";
    if (b === "law") {
      if (id === "law_judge" || id === "law_supreme") return "robe";
      if (id === "law_attorney") return "suit";
      return "uniform";
    }
    return "casual";
  }
  function crownOn() {
    return state.job && (state.job.rank === "pol_president" || state.job.rank === "pol_pm");
  }
  function chainOn() {
    return state.job && (state.job.rank === "cr_don" || state.job.rank === "cr_king");
  }

  function fill(text) {
    var parent = relOf("parent")[0];
    var child = children()[0];
    var p = partner();
    var map = {
      name: esc(fullName()),
      country: esc(country().name),
      city: esc(country().city),
      parent: parent ? esc(parent.name) : "родитель",
      bully: esc(state.npc.bully || "одноклассник"),
      crush: esc(state.npc.crush || "одноклассник"),
      partner: p ? esc(p.name) : "партнёр",
      child: child ? esc(child.name) : "ребёнок",
      job: state.job ? esc(rankById(state.job.rank).title) : "без работы",
      boss: esc(state.npc.boss || "начальник"),
      rival: esc(state.npc.rival || "соперник")
    };
    var out = String(text || "");
    out = out.replace(/\{g:([^|}]+)\|([^}]+)\}/g, function (_, a, b) { return state.gender === "f" ? b : a; });
    out = out.replace(/\{(\w+)\}/g, function (_, k) { return map[k] != null ? map[k] : ""; });
    return out;
  }

  function reqOk(req) {
    if (!req) return true;
    if (req.flag && !state.flags[req.flag]) return false;
    if (req.notFlag && state.flags[req.notFlag]) return false;
    if (req.branch && (!state.job || state.job.branch !== req.branch)) return false;
    if (req.notBranch && state.job && state.job.branch === req.notBranch) return false;
    if (req.inPrison === true && !state.prison) return false;
    if (req.inPrison === false && state.prison) return false;
    if (req.married && state.civil !== "married") return false;
    if (req.single && state.civil !== "single") return false;
    if (req.dating && state.civil !== "dating" && state.civil !== "engaged") return false;
    if (req.datingOrMarried && state.civil !== "dating" && state.civil !== "engaged" && state.civil !== "married") return false;
    if (req.rocky && !(partner() && partner().relation < 42)) return false;
    if (req.hasChild && !children().length) return false;
    if (req.hasJob && !state.job) return false;
    if (req.unemployed && (state.job || state.prison || state.age < 18)) return false;
    if (req.hasBusiness && !state.business) return false;
    if (req.student && !state.education.current) return false;
    if (req.sick && !state.conditions.length) return false;
    if (req.highStress && state.stats.stress < 70) return false;
    if (req.heir && !state.isHeir) return false;
    if (req.wanted && !(state.wanted || state.fugitive || state.heat >= 25)) return false;
    if (req.politician && (!state.job || state.job.branch !== "politics")) return false;
    if (req.gov && country().gov !== req.gov) return false;
    if (req.trait && !hasTrait(req.trait)) return false;
    if (req.disease && !state.conditions.some(function (c) { return c.id === req.disease; })) return false;
    if (req.owns && !state.properties.some(function (p) { return p.id === req.owns; })) return false;
    if (req.minMoney != null && state.money < req.minMoney) return false;
    if (req.maxMoney != null && state.money > req.maxMoney) return false;
    if (req.minFame != null && state.stats.fame < req.minFame) return false;
    if (req.minHeat != null && state.heat < req.minHeat) return false;
    if (req.gender && state.gender !== req.gender) return false;
    if (req.minStat) for (var s in req.minStat) if (state.stats[s] < req.minStat[s]) return false;
    if (req.minSkill) for (var k in req.minSkill) if ((state.skills[k] || 0) < req.minSkill[k]) return false;
    return true;
  }

  function eventAllowed(ev) {
    if (!ev || !ev.choices || !ev.choices.length) return false;
    if (state.age < ev.minAge || state.age > ev.maxAge) return false;
    if (ev.once !== false && state.seen[ev.id]) return false;
    if (state.cooldowns[ev.id] && state.cooldowns[ev.id] > state.turn) return false;
    if (!reqOk(ev.req)) return false;
    var tags = ev.tags || [];
    if (state.prison) {
      if (tags.indexOf("prison") < 0 && tags.indexOf("family") < 0 && tags.indexOf("legal") < 0) return false;
    } else if (tags.indexOf("prison") >= 0 && !(ev.req && ev.req.flag)) return false;
    return true;
  }

  function eventWeight(ev) {
    var w = ev.weight || 5;
    var tags = ev.tags || [];
    if (tags.indexOf("school") >= 0 && state.age >= 7 && state.age <= 17) w *= 1.5;
    if (tags.indexOf("career") >= 0 && state.job) w *= 1.45;
    if (tags.indexOf("poor") >= 0 && state.money < 3000) w *= 2.1;
    if (tags.indexOf("poor") >= 0 && state.money > 40000) w *= 0.15;
    if (tags.indexOf("rich") >= 0 && netWorth() > 200000) w *= 2;
    if (tags.indexOf("rich") >= 0 && netWorth() < 60000) w *= 0.2;
    if (tags.indexOf("crime") >= 0 && (state.heat > 8 || (state.job && state.job.branch === "crime"))) w *= 1.7;
    if (tags.indexOf("health") >= 0 && (state.stats.health < 55 || state.stats.stress > 68)) w *= 1.6;
    if (tags.indexOf("fame") >= 0 && state.stats.fame > 40) w *= 1.7;
    if (tags.indexOf("politics") >= 0 && state.job && state.job.branch === "politics") w *= 1.8;
    if (tags.indexOf("love") >= 0 && !partner()) w *= 1.25;
    if (hasTrait("unlucky") && tags.indexOf("bad") >= 0) w *= 1.65;
    if (hasTrait("lucky") && tags.indexOf("good") >= 0) w *= 1.5;
    if (hasTrait("gambler") && tags.indexOf("vice") >= 0) w *= 1.8;
    if (ev.req && ev.req.flag) w *= 4;
    return w;
  }

  function pickEvents(count) {
    var pool = WORLD.events.filter(eventAllowed);
    var chains = pool.filter(function (ev) { return ev.req && ev.req.flag; });
    if (chains.length && Math.random() < 0.62) {
      state.queue.push(weighted(chains).id);
      count -= 1;
    }
    while (count > 0 && pool.length) {
      var chosen = weighted(pool);
      if (!chosen) break;
      if (state.queue.indexOf(chosen.id) < 0) state.queue.push(chosen.id);
      pool = pool.filter(function (ev) { return ev.id !== chosen.id; });
      count -= 1;
    }
  }
  function weighted(arr) {
    var sum = 0;
    var weights = arr.map(function (ev) { var w = eventWeight(ev); sum += w; return w; });
    var roll = Math.random() * sum;
    for (var i = 0; i < arr.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  }

  function rollCheck(check) {
    var value = check.stat ? state.stats[check.stat] : (state.skills[check.skill] || 0);
    var chance = 0.4 + (value - check.min) / 130;
    if (hasTrait("lucky")) chance += 0.07;
    if (hasTrait("unlucky")) chance -= 0.08;
    if (check.skill === "charisma" && hasTrait("charismatic")) chance += 0.08;
    chance = clamp(chance, 0.08, 0.93);
    return Math.random() < chance;
  }

  function cleanBundle(bundle) {
    if (!bundle) return {};
    var copy = {};
    for (var k in bundle) {
      if (k === "minigame" || k === "skill" || k === "success" || k === "fail") continue;
      copy[k] = bundle[k];
    }
    return copy;
  }

  function applyBundle(raw, res) {
    var bundle = cleanBundle(raw);
    if (res && res.money) bundle.money = (bundle.money || 0) + res.money;
    ["health", "happiness", "intelligence", "looks", "karma", "stress", "fame"].forEach(function (k) {
      if (bundle[k]) addStat(k, bundle[k]);
    });
    if (bundle.skills) for (var s in bundle.skills) addSkill(s, bundle.skills[s]);
    if (bundle.money) addMoney(bundle.money);
    if (bundle.flag) state.flags[bundle.flag] = true;
    if (bundle.flags) for (var f in bundle.flags) state.flags[f] = bundle.flags[f];
    if (bundle.heat) state.heat = clamp(state.heat + bundle.heat, 0, 100);
    if (state.heat >= 25) { state.wanted = true; state.counters.wasWanted = 1; }
    if (bundle.gpa) state.education.gpa = clamp(state.education.gpa + bundle.gpa, 2, 5);
    if (bundle.performance && state.job) state.job.performance = clamp(state.job.performance + bundle.performance, 0, 100);
    if (bundle.approval && state.politics) state.politics.approval = clamp(state.politics.approval + bundle.approval, 0, 100);
    if (bundle.respect && state.prison) state.prison.respect = clamp(state.prison.respect + bundle.respect, 0, 100);
    if (bundle.combat) state.combat = clamp(state.combat + bundle.combat, 0, 100);
    if (bundle.disease) inflict(bundle.disease);
    if (bundle.cure) cure(bundle.cure);
    if (bundle.relation) shiftRelation(bundle.relationRole, bundle.relation);
    if (bundle.counters) for (var c in bundle.counters) state.counters[c] = (state.counters[c] || 0) + bundle.counters[c];
    if (bundle.jail) imprison(bundle.jail);
    if (bundle.fire) loseJob("Вас отстраняют от должности.");
    if (bundle.baby) haveChild();
    if (bundle.endRelationship) divorceNow(bundle.endRelationship);
    if (bundle.flag === "met_partner") ensurePartner();
    if (bundle.flag === "engaged") state.civil = state.civil === "married" ? "married" : "engaged";
    if (bundle.flag === "buried_parent") buryParent();
    if (bundle.flag === "got_grant" && state.education.current) state.education.current.free = true;
    if (bundle.flag === "dropped_out") state.education.current = null;
    if (bundle.flag === "wants_ipo" && state.business) tryIpo(true);
    if (bundle.item) state.items[bundle.item] = (state.items[bundle.item] || 0) + 1;
    if (bundle.kill) state.stats.health = 0;
    var kind = "info";
    if ((bundle.money || 0) > 0) kind = "money";
    if ((bundle.health || 0) < 0 || bundle.disease) kind = "health";
    if (bundle.jail) kind = "crime";
    if (bundle.baby || bundle.relation) kind = "love";
    if ((bundle.fame || 0) >= 8) kind = "epic";
    if (bundle.log) log(bundle.log, kind);
    if (res && res.log) log(res.log, res.win ? "good" : "bad");
    if (bundle.next) state.delayed.push({ id: bundle.next, inTurns: bundle.nextDelay || 0 });
    if (state.stats.health <= 0 && state.age > 0) die("здоровье сдалось");
  }

  function shiftRelation(role, delta) {
    var list = [];
    if (role === "partner" && partner()) list = [partner()];
    else if (role === "child") list = children();
    else if (role === "parent" || role === "sibling" || role === "friend") list = relOf(role);
    else if (role === "crush") return;
    else list = state.relationships.filter(function (r) { return r.alive; }).slice(0, 1);
    if (!list.length) return;
    var target = list[0];
    if (target.traits.indexOf("loyal") >= 0 && delta > 0) delta += 2;
    if (target.traits.indexOf("toxic") >= 0) delta -= 2;
    target.relation = clamp(target.relation + delta, 0, 100);
  }

  function inflict(id) {
    if (state.conditions.some(function (c) { return c.id === id; })) return;
    if (hasTrait("iron_immune") && Math.random() < 0.45 && id !== "heart") return;
    var d = diseaseById(id);
    if (!d) return;
    state.conditions.push({ id: id, left: d.duration });
    log("Диагноз: " + d.name + ".", "health");
  }
  function cure(id) {
    state.conditions = state.conditions.filter(function (c) { return c.id !== id; });
  }

  function imprison(years) {
    if (years < 0 && state.prison) {
      state.prison.years = Math.max(0, state.prison.years + years);
      if (state.prison.years <= 0) releasePrison(false);
      return;
    }
    if (years > 0) {
      if (!state.prison) {
        state.prison = { years: years, respect: 20, gang: false };
        state.counters.arrests += 1;
        loseJob("Срок обрывает контракт.");
        SFX.play("jail");
        log("Свобода кончается на " + years + " " + (years === 1 ? "год" : "года") + ".", "crime");
      } else state.prison.years += years;
      state.wanted = false;
    }
  }
  function releasePrison(escape) {
    state.prison = null;
    if (escape) {
      state.fugitive = true;
      state.wanted = true;
      state.heat = 100;
      state.counters.escapes += 1;
      state.flags.just_released = false;
      log("Вы на свободе без разрешения. Ищите тишину.", "crime");
    } else {
      state.heat = Math.max(0, state.heat - 30);
      state.fugitive = false;
      state.wanted = state.heat >= 25;
      state.flags.just_released = true;
      log("Ворота открывают по сроку.", "good");
    }
  }
  function loseJob(reason) {
    if (!state.job) return;
    state.job = null;
    state.npc.boss = null;
    state.relationships = state.relationships.filter(function (r) { return r.role !== "coworker"; });
    if (reason) log(reason, "bad");
  }

  function ensurePartner() {
    if (partner()) { state.civil = state.civil === "married" ? "married" : "dating"; return; }
    var p = makePerson({ role: "partner", age: clamp(state.age + irand(-3, 4), 18, 70), relation: 62, money: irand(1000, 40000) });
    state.partnerId = p.id;
    state.civil = "dating";
    log(p.name + " входит в вашу жизнь.", "love");
  }
  function haveChild() {
    if (state.age < 16) return;
    var gender = Math.random() < 0.5 ? "m" : "f";
    var idn = randomIdentity(state.country, gender);
    var look = GFX.randomLook(state.seq + 99, gender, 0);
    look.skin = state.look.skin;
    var child = makePerson({
      role: "child", gender: gender, name: idn.name, surname: state.surname, age: 0,
      relation: 80, money: 0, appearance: look, job: "ребёнок",
      traits: [pick(state.traits.concat(["calm"]))]
    });
    state.counters.births += 1;
    addStat("happiness", 8);
    addStat("stress", 8);
    log("Рождается " + child.name + ".", "love");
  }
  function buryParent() {
    var parents = relOf("parent").sort(function (a, b) { return b.age - a.age; });
    if (!parents.length) return;
    parents[0].alive = false;
    log(parents[0].name + " уходит из жизни.", "bad");
  }
  function divorceNow(mode) {
    var p = partner();
    if (!p) { state.civil = "single"; return; }
    var cut = mode === "prenup" ? 0.12 : 0.45;
    if (state.money > 0) addMoney(-Math.round(state.money * cut));
    p.role = "ex";
    p.relation = 15;
    state.partnerId = null;
    state.civil = "single";
    state.counters.divorces += 1;
    log("Брак закрыт. Доля, которая ушла: " + Math.round(cut * 100) + "%.", "bad");
  }

  function meets(rank) {
    if (state.age < (rank.minAge || 0)) return { ok: false, why: "нужен возраст " + rank.minAge };
    if (rank.minLooks && state.stats.looks < rank.minLooks) return { ok: false, why: "нужна внешность " + rank.minLooks };
    var skills = rank.skills || {};
    var eduOk = !!(rank.edu && state.education.completed.indexOf(rank.edu) >= 0);
    for (var key in skills) {
      var need = skills[key] - (eduOk ? 12 : 0);
      if ((state.skills[key] || 0) < need) return { ok: false, why: SKILL_NAMES[key] + " " + Math.ceil(need) };
    }
    if (rank.eduStrict && !eduOk) return { ok: false, why: "нужен диплом" };
    if (state.job && rank.years && state.job.years < rank.years) return { ok: false, why: "стаж " + rank.years + " г." };
    if (state.job && rank.perf && state.job.performance < rank.perf) return { ok: false, why: "эффективность " + rank.perf };
    return { ok: true, why: "" };
  }
  function openRanks() {
    var cur = state.job ? state.job.rank : null;
    var list = [];
    CAREERS.branches.forEach(function (b) {
      b.ranks.forEach(function (r) {
        var open = false;
        if (!cur && r.entry) open = true;
        else if (cur && r.after && r.after.indexOf(cur) >= 0) open = true;
        if (open) list.push(r);
      });
    });
    return list;
  }
  function hire(rank) {
    var employers = (CAREERS.employers[rank.branch] || ["Контора"]);
    var first = !state.job;
    state.job = {
      branch: rank.branch,
      rank: rank.id,
      years: 0,
      performance: 55,
      employer: pick(employers),
      illegal: rank.perk === "crime"
    };
    state.npc.boss = randomIdentity(state.country, Math.random() < 0.5 ? "m" : "f").name;
    state.relationships = state.relationships.filter(function (r) { return r.role !== "coworker"; });
    makePerson({ role: "coworker", relation: irand(35, 70), age: irand(22, 55), job: "коллега" });
    makePerson({ role: "coworker", relation: irand(30, 65), age: irand(24, 60), job: "коллега" });
    if (first) state.counters.jobs += 1;
    else state.counters.promos += 1;
    if (rank.perk === "politics") state.politics = state.politics || { approval: 46, laws: [], corruption: 0 };
    if (rank.perk === "fame") addStat("fame", 6);
    if (rank.id === "cr_don" || rank.id === "cr_king") state.counters.don = 1;
    log((first ? "Вас берут: " : "Новая ступень: ") + rank.title + " · " + state.job.employer + ".", "good");
    SFX.play("promo");
    if (rank.perk === "open-business" && !state.business) toast("Можно открыть компанию во вкладке карьеры.");
  }

  function businessValue() {
    if (!state.business) return 0;
    var def = CAREERS.businesses.filter(function (b) { return b.id === state.business.type; })[0];
    var b = state.business;
    return Math.round((def.base * (1.2 + b.quality / 70) * (0.6 + b.reputation / 80) + b.cash) * (b.public ? 1.35 : 1));
  }
  function assetValue(p) {
    var def = propDef(p.id);
    if (!def) return 0;
    return Math.round(def.price * state.housing * (1 + (p.reno || 0) * 0.35));
  }
  function netWorth() {
    var n = state.money + state.deposit + state.trust;
    state.properties.forEach(function (p) { n += assetValue(p); });
    state.vehicles.forEach(function (v) { var d = vehDef(v.id); if (d) n += d.price * 0.7; });
    state.luxury.forEach(function (id) {
      var item = WORLD.luxury.filter(function (x) { return x.id === id; })[0];
      if (item) n += item.price;
    });
    n += businessValue();
    state.portfolio.forEach(function (pos) {
      var price = quote(pos.id);
      n += pos.qty * price;
    });
    state.loans.forEach(function (l) { n -= l.left; });
    return n;
  }
  function quote(id) {
    var hist = state.market.history[id];
    if (!hist || !hist.length) return 1;
    return hist[hist.length - 1];
  }

  function livingCost(fraction) {
    var base = 9000 * country().cost * state.lifestyle;
    if (state.age < 18 && relOf("parent").length) base *= 0.25;
    if (state.prison) base = 400;
    var kids = children().filter(function (c) { return c.age < 18; }).length;
    return (base + kids * 2800 * country().cost) * fraction;
  }

  function advance(months) {
    var crossed = false;
    if (months >= 12) { state.age += 1; state.year += 1; crossed = true; }
    else {
      state.months += 6;
      if (state.months >= 12) { state.months = 0; state.age += 1; state.year += 1; crossed = true; }
    }
    state.turn += 1;
    return crossed ? 1 : 0.5;
  }

  function tick(months) {
    if (!state || state.dead || state.busy) return;
    try {
      var fraction = months >= 12 ? 1 : 0.5;
      var yearBefore = state.year;
      advance(months);
      var birthday = state.year !== yearBefore;
      SFX.play("year");
      document.body.classList.add("pulse");
      setTimeout(function () { document.body.classList.remove("pulse"); }, 500);
      log("Прожито: " + ageLabel() + ".", "epic");
      if (state.age === 18 && state.trust > 0) {
        addMoney(state.trust);
        log("Доверительный счёт открывается: " + money(state.trust) + ".", "money");
        state.trust = 0;
      }
      schoolYear(birthday);
      studyYear(fraction);
      jobYear(fraction);
      businessYear(fraction);
      politicsYear(fraction);
      assetsYear(fraction);
      bankYear(fraction);
      bodyYear(fraction);
      peopleYear(fraction);
      marketYear(fraction);
      prisonYear(fraction);
      state.heat = clamp(state.heat - (state.items.burner ? 8 : 4) * fraction, 0, 100);
      if (state.heat < 20 && !state.fugitive) state.wanted = false;
      delayedYear();
      if (relOf("parent").some(function (p) { return p.age > 68; })) state.flags.parent_fading = true;
      var count = fraction >= 1 ? (Math.random() < 0.42 ? 2 : 1) : (Math.random() < 0.7 ? 1 : 0);
      pickEvents(count);
      if (state.flags.just_released) state.flags.just_released = false;
      checkDeath();
      achievements();
      save();
      render();
      if (!state.dead) showNext();
      if (state.stats.health < 28) SFX.play("heartbeat");
    } catch (err) {
      console.error(err);
      toast("Сбой года: " + err.message);
      state.busy = false;
      render();
    }
  }

  function schoolYear(birthday) {
    if (!birthday || state.age < 7 || state.age > 17) {
      if (birthday && state.age === 18 && state.education.completed.indexOf("school") < 0) {
        state.education.completed.push("school");
        state.flags.graduated = true;
        log("Школа позади.", "good");
      }
      return;
    }
    if (state.flags["grade_" + state.age]) return;
    state.flags["grade_" + state.age] = true;
    var drift = (state.stats.intelligence - 50) / 80;
    state.education.gpa = clamp(state.education.gpa + drift * 0.15, 2, 5);
    state.education.clubs.forEach(function (club) {
      if (club === "sport") addSkill("sports", 3);
      if (club === "chess") addStat("intelligence", 1.2);
      if (club === "music") addSkill("creative", 3);
      if (club === "code") addSkill("programming", 3);
    });
    log("Школьный год. Средний балл: " + state.education.gpa.toFixed(1) + ".", "info");
    if (state.age === 17) {
      state.education.completed.push("school");
      state.flags.graduated = true;
      log("Школа позади.", "good");
    }
  }
  function studyYear(fraction) {
    var cur = state.education.current;
    if (!cur) return;
    var edu = eduById(cur.id);
    if (!edu) { state.education.current = null; return; }
    if (!cur.free) addMoney(-edu.cost * country().cost * fraction);
    cur.left -= fraction;
    addSkill(edu.skill, edu.gain || 6);
    addStat("intelligence", 1);
    addStat("stress", (edu.stress || 3));
    if (state.stats.stress > 88 && state.stats.intelligence < 45 && Math.random() < 0.35) {
      state.education.current = null;
      log("Учёба сорвалась: слишком тяжело.", "bad");
      return;
    }
    if (cur.left <= 0) {
      state.education.completed.push(edu.id);
      state.education.current = null;
      log("Завершено: " + edu.name + ".", "good");
      SFX.play("fanfare");
    }
  }
  function jobYear(fraction) {
    if (!state.job || state.prison) return;
    var rank = rankById(state.job.rank);
    if (!rank) return;
    var gross = rank.pay * country().wage * fraction * (0.75 + state.job.performance / 180);
    var tax = country().tax + (gross > 150000 ? 0.06 : 0);
    if (state.politics && state.politics.laws && state.politics.laws.indexOf("tax") >= 0) tax += 0.04;
    if (rank.perk === "crime") tax = 0.02;
    addMoney(gross * (1 - tax));
    state.job.years += fraction;
    var skill = BRANCH_SKILL[state.job.branch];
    addSkill(skill, 2.2 * fraction);
    var drift = ((state.skills[skill] || 0) - 40) / 25 - state.stats.stress / 40;
    state.job.performance = clamp(state.job.performance + drift * 8 * fraction, 1, 100);
    if (rank.perk === "crime") state.heat = clamp(state.heat + 6 * fraction, 0, 100);
    if (state.job.performance < 22 && Math.random() < 0.4 * fraction) loseJob("Эффективность падает ниже терпения работодателя.");
    if (state.heat > 55 && rank.perk === "crime" && Math.random() < 0.18 * fraction * country().police) {
      imprison(irand(2, 6));
    }
  }
  function businessYear(fraction) {
    if (!state.business) return;
    var b = state.business;
    var def = CAREERS.businesses.filter(function (x) { return x.id === b.type; })[0];
    var m = (b.marketing || 30) / 100;
    var pay = (b.payroll || 30) / 100;
    var rnd = (b.rnd || 30) / 100;
    var sum = m + pay + rnd || 1;
    m /= sum; pay /= sum; rnd /= sum;
    var revenue = def.base * fraction * (0.45 + m) * (0.55 + b.quality / 120) * (0.7 + Math.min(12, b.staff) / 10) * country().business * state.housing;
    revenue *= 0.85 + Math.random() * 0.3;
    if (b.scandal) revenue *= 0.72;
    var costs = revenue * (0.35 + pay * 0.45) + def.base * 0.06 + revenue * rnd * 0.35;
    var profit = revenue - costs;
    b.cash += profit;
    b.quality = clamp(b.quality + rnd * 18 - 2, 5, 100);
    b.reputation = clamp(b.reputation + m * 16 - 3 + (b.scandal ? -8 : 0), 0, 100);
    b.age += fraction;
    b.scandal = false;
    if (fraction >= 1 && Math.random() < 0.18) {
      b.scandal = true;
      log(def.name + " ловит удар конкурентов.", "bad");
    }
    log(def.name + ": выручка " + money(revenue) + ", прибыль " + money(profit) + ".", profit >= 0 ? "money" : "bad");
    addSkill("finance", 2);
  }
  function politicsYear(fraction) {
    if (!state.politics) return;
    var drift = ((state.skills.charisma + state.skills.law) / 80 - state.stats.stress / 90 - state.politics.corruption / 40) * fraction;
    state.politics.approval = clamp(state.politics.approval + drift * 6, 1, 99);
    if (state.job && (state.job.rank === "pol_president" || state.job.rank === "pol_pm") && state.politics.approval < 22 && Math.random() < 0.45) {
      loseJob("Рейтинг роняет кресло.");
      state.politics = null;
      log("Власть кончается быстрее, чем каденция.", "bad");
    }
  }
  function assetsYear(fraction) {
    state.housing = clamp(state.housing * (1 + (Math.random() - 0.48) * 0.04), 0.7, 1.8);
    var rent = 0;
    var upkeep = 0;
    state.properties.forEach(function (p) {
      var def = propDef(p.id);
      upkeep += def.upkeep * country().cost * fraction;
      if (!p.home) rent += def.rent * country().wage * (0.65 + (p.reno || 0) * 0.4) * fraction;
      if (Math.random() < 0.01 * country().crime) log(def.name + " требует ремонта после чужого визита.", "bad");
    });
    state.vehicles.forEach(function (v) {
      var def = vehDef(v.id);
      upkeep += def.upkeep * fraction;
      if (Math.random() < def.theft * country().crime * fraction) {
        state.vehicles = state.vehicles.filter(function (x) { return x !== v; });
        log(def.name + " угнали.", "bad");
      } else if (Math.random() < def.crash * fraction) {
        addStat("health", -8);
        addMoney(-def.price * 0.05);
        log("Авария на " + def.name + ".", "health");
      }
    });
    if (rent) addMoney(rent);
    if (upkeep) addMoney(-upkeep);
    var bill = livingCost(fraction);
    if (state.age < 18 && relOf("parent").length) bill = Math.min(bill, Math.max(0, state.money) * 0.15);
    if (bill) addMoney(-bill);
    if (state.money < 0) {
      addStat("stress", 4 * fraction);
      state.flags.debt_pressure = true;
    }
  }
  function bankYear(fraction) {
    if (state.deposit > 0) {
      var gain = state.deposit * 0.04 * fraction;
      state.deposit += gain;
    }
    state.loans.forEach(function (l) {
      l.left *= 1 + l.rate * fraction;
      var pay = Math.min(state.money > 0 ? state.money : 0, l.payment * fraction, l.left);
      if (pay > 0) { addMoney(-pay); l.left -= pay; }
      else if (fraction >= 1) {
        addStat("stress", 5);
        state.credit = clamp((state.credit || 700) - 40, 300, 850);
        log("Платёж пропущен. Коллекторы ставят напоминание.", "bad");
      }
    });
    state.loans = state.loans.filter(function (l) { return l.left > 50; });
  }
  function bodyYear(fraction) {
    var ageHit = state.age > 48 ? (state.age - 48) * 0.18 * fraction : 0;
    addStat("health", (state.lifestyle < 1 ? 1 : 0) - ageHit - state.stats.stress * 0.03 * fraction);
    state.conditions.forEach(function (c) {
      var d = diseaseById(c.id);
      if (!d) return;
      addStat("health", -d.severity * 0.45 * fraction);
      addStat("happiness", -2 * fraction);
      c.left -= fraction;
    });
    state.conditions = state.conditions.filter(function (c) { return c.left > 0; });
    if (state.stats.stress > 85 && fraction >= 1 && Math.random() < 0.45) inflict("burnout");
    if (state.age > 55 && Math.random() < 0.05 * fraction) inflict("pressure");
    addStat("stress", -6 * fraction);
    addStat("happiness", (50 - state.stats.stress) / 30);
    if (state.age > 40) addStat("looks", -0.35 * fraction);
    addStat("fame", -1.2 * fraction);
    var home = state.properties.filter(function (p) { return p.home; })[0];
    if (home) addStat("happiness", propDef(home.id).comfort / 80);
  }
  function peopleYear(fraction) {
    state.relationships.forEach(function (r) {
      if (!r.alive) return;
      r.age += fraction;
      var drift = -0.8 * fraction;
      if (r.traits.indexOf("loyal") >= 0) drift += 1.2 * fraction;
      if (r.traits.indexOf("toxic") >= 0) drift -= 2 * fraction;
      if (r.role === "partner") drift += (state.stats.happiness - 50) / 40;
      r.relation = clamp(r.relation + drift, 0, 100);
      if (r.role === "parent" && r.age > 78 && Math.random() < (r.age - 76) * 0.02) {
        r.alive = false;
        state.flags.parent_fading = true;
        log(r.name + " умирает. Дом становится тише.", "bad");
      }
    });
    var p = partner();
    if (p && state.civil !== "married" && p.relation < 18) {
      p.role = "ex";
      state.partnerId = null;
      state.civil = "single";
      log(p.name + " выходит из отношений.", "love");
    }
  }
  function marketYear(fraction) {
    if (fraction < 1 && Math.random() < 0.5) return;
    var news = null;
    if (Math.random() < 0.55) news = pick(WORLD.news);
    WORLD.market.forEach(function (asset) {
      var hist = state.market.history[asset.id];
      var price = hist[hist.length - 1];
      var jump = asset.vol * (Math.random() * 2 - 1);
      if (news && news.sectors[asset.sector]) jump += news.sectors[asset.sector];
      price = Math.max(1, price * (1 + jump));
      hist.push(Math.round(price * 100) / 100);
      if (hist.length > 28) hist.shift();
    });
    if (news) {
      state.market.headline = news.title;
      log("Рынок: " + news.title + ".", "money");
    }
    state.portfolio.forEach(function (pos) {
      if (pos.lev <= 1) return;
      var price = quote(pos.id);
      if (pos.qty > 0 && price < pos.avg * (1 - 0.7 / pos.lev)) {
        addMoney(pos.qty * price - pos.qty * pos.avg / pos.lev);
        log("Маржин-колл закрывает " + pos.id + ".", "bad");
        pos.qty = 0;
      }
    });
    state.portfolio = state.portfolio.filter(function (p) { return p.qty !== 0; });
  }
  function prisonYear(fraction) {
    if (!state.prison) return;
    state.prison.years -= fraction;
    addStat("stress", 4);
    addStat("happiness", -3);
    if (state.prison.gang) state.prison.respect = clamp(state.prison.respect + 4, 0, 100);
    if (state.prison.years <= 0) releasePrison(false);
  }
  function delayedYear() {
    state.delayed.forEach(function (d) { d.inTurns -= 1; });
    state.delayed.filter(function (d) { return d.inTurns <= 0; }).forEach(function (d) { state.queue.unshift(d.id); });
    state.delayed = state.delayed.filter(function (d) { return d.inTurns > 0; });
  }
  function checkDeath() {
    if (state.dead) return;
    if (state.stats.health <= 0) return die("организм не выдержал");
    if (state.age > 78) {
      var chance = (state.age - 78) * 0.025 * (1.35 - state.stats.health / 100);
      if (hasTrait("fragile")) chance *= 1.25;
      if (hasTrait("iron_immune")) chance *= 0.8;
      if (Math.random() < chance) die("возраст забирает своё");
    }
  }

  function epitaph() {
    var rank = state.job ? rankById(state.job.rank) : null;
    if (rank && (rank.id === "pol_president" || rank.id === "pol_pm")) return "Глава государства";
    if (rank && (rank.id === "cr_don" || rank.id === "cr_king")) return "Криминальный барон";
    if (state.lifetime.peak >= 10000000 || netWorth() >= 10000000) return "Магнат";
    if (state.lifetime.peak >= 1000000) return "Миллионер";
    if (state.flags.nobel_called || (rank && rank.id === "med_nobel")) return "Гений";
    if (state.stats.fame >= 80) return "Легенда";
    if (rank && (rank.id === "sp_legend" || rank.id === "sp_eworld")) return "Чемпион";
    if (state.stats.karma >= 85) return "Светлая память";
    if (state.stats.karma <= 18 && state.heat > 20) return "Тень эпохи";
    if (state.age >= 90) return "Долгожитель";
    if (state.age < 40) return "Оборванная жизнь";
    if (state.lifetime.peak < 20000 && state.stats.fame < 12) return "Неудачник";
    return "Своя жизнь";
  }
  function die(reason) {
    if (state.dead) return;
    var title = epitaph();
    state.dead = { reason: reason, title: title, age: state.age };
    state.queue = [];
    state.busy = true;
    state.eventLock = true;
    var text = fullName() + " (" + state.age + ") уходит в " + state.year + " году. Причина: " + reason + ". Пик капитала: " + money(state.lifetime.peak) + ". Детей: " + children().length + ".";
    log(text, "bad");
    var hall = loadHall();
    hall.unshift({ name: fullName(), years: state.age, title: title, country: country().name, money: state.lifetime.peak, text: text });
    localStorage.setItem(HALL, JSON.stringify(hall.slice(0, 30)));
    SFX.play("heartbeat");
    save();
    render();
    var heirs = children().map(function (c) {
      return '<button type="button" data-heir="' + c.id + '">Продолжить за ' + esc(c.name) + " (" + Math.floor(c.age) + ")</button>";
    }).join("");
    $("modal-root").innerHTML = '<div class="modal-back"><div class="modal"><div class="scene">' + GFX.tomb({ name: fullName(), years: (state.year - state.age) + "–" + state.year, title: title }) + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="btn-row">' + heirs + '<button type="button" id="dead-new">Новая жизнь</button></div></div></div>';
    var box = $("modal-root");
    box.onclick = function (e) {
      var heir = e.target.closest("[data-heir]");
      if (heir) becomeHeir(heir.getAttribute("data-heir"));
      if (e.target.id === "dead-new") { state = null; localStorage.removeItem(SAVE); closeModal(); showMenu(); }
    };
  }
  function becomeHeir(id) {
    var child = personById(id);
    if (!child) return;
    var share = (state.will.children || 0) / 100;
    var cash = Math.max(0, state.money) * share;
    state.dynasty.push({ name: fullName(), age: state.age, title: state.dead.title, year: state.year });
    state.relationships.forEach(function (r) {
      if (r.role === "parent") r.role = "ancestor";
      if (r.role === "child" && r.id !== child.id) r.role = "sibling";
    });
    var spouse = partner();
    if (spouse) { spouse.role = "parent"; spouse.relation = 70; }
    child.role = "memory";
    state.name = child.name;
    state.surname = child.surname;
    state.gender = child.gender;
    state.age = Math.max(0, Math.floor(child.age));
    state.months = 0;
    state.look = child.appearance;
    state.traits = [child.traits[0] || "empath", pick(WORLD.traits).id].filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (state.age < 18) {
      Object.keys(state.skills).forEach(function (sk) { state.skills[sk] = Math.round((state.skills[sk] || 0) * 0.2); });
      state.stats.intelligence = clamp(42 + (state.traits.indexOf("prodigy") >= 0 ? 12 : 0), 0, 100);
      state.stats.fame = 0;
    }
    state.stats.health = 75;
    state.stats.happiness = 60;
    state.stats.stress = 25;
    state.stats.fame = Math.round(state.stats.fame * 0.2);
    state.money = state.age < 18 ? 400 : cash;
    state.trust = state.age < 18 ? cash : 0;
    if (share < 0.35) {
      state.money += state.properties.reduce(function (s, p) { return s + assetValue(p); }, 0) * share;
      state.properties = [];
    }
    state.job = null;
    state.business = null;
    state.politics = null;
    state.prison = null;
    state.heat = 0;
    state.wanted = false;
    state.civil = "single";
    state.partnerId = null;
    state.dead = null;
    state.busy = false;
    state.eventLock = false;
    state.isHeir = true;
    state.flags = { heir: true };
    state.seen = {};
    state.queue = [];
    state.conditions = [];
    state.education.current = null;
    log("Жизнь продолжается в " + child.name + ".", "epic");
    $("modal-root").innerHTML = "";
    save();
    render();
    toast("Вы играете за наследника.");
  }

  function achievements() {
    var tests = {
      born: function () { return true; },
      school: function () { return state.education.completed.indexOf("school") >= 0; },
      degree: function () { return state.education.completed.some(function (id) { return id !== "school"; }); },
      job: function () { return state.counters.jobs > 0; },
      promo: function () { return state.counters.promos > 0; },
      million: function () { return state.lifetime.peak >= 1000000 || netWorth() >= 1000000; },
      mogul: function () { return netWorth() >= 10000000; },
      married: function () { return state.counters.weddings > 0; },
      parent: function () { return state.counters.births > 0; },
      divorced: function () { return state.counters.divorces > 0; },
      busted: function () { return state.counters.arrests > 0; },
      escape: function () { return state.counters.escapes > 0; },
      don: function () { return !!state.counters.don; },
      president: function () { return state.job && (state.job.rank === "pol_president" || state.job.rank === "pol_pm"); },
      nobel: function () { return !!state.flags.nobel_called || (state.job && state.job.rank === "med_nobel"); },
      famous: function () { return state.stats.fame >= 80; },
      broke: function () { return state.money < -4000; },
      century: function () { return state.age >= 100; },
      ipo: function () { return state.counters.ipos > 0; },
      champ: function () { return state.job && (state.job.rank === "sp_legend" || state.job.rank === "sp_eworld"); },
      island: function () { return state.properties.some(function (p) { return p.id === "island"; }); },
      heir: function () { return state.isHeir; },
      philanthropy: function () { return state.counters.charity >= 100000; },
      heist: function () { return state.counters.heists > 0; },
      judge: function () { return state.job && (state.job.rank === "law_judge" || state.job.rank === "law_supreme"); },
      cleared: function () { return state.counters.wasWanted && state.heat <= 0 && !state.prison && !state.fugitive; }
    };
    WORLD.achievements.forEach(function (a) {
      if (state.achievements.indexOf(a.id) >= 0) return;
      if (tests[a.id] && tests[a.id]()) {
        state.achievements.push(a.id);
        log("Достижение: " + a.name + ".", "epic");
        SFX.play("fanfare");
      }
    });
  }

  function showNext() {
    if (state.dead) return;
    if (!state.queue.length) {
      $("modal-root").innerHTML = "";
      $("modal-root").onclick = null;
      state.busy = false;
      state.eventLock = false;
      render();
      return;
    }
    var id = state.queue.shift();
    var ev = eventById(id);
    if (!ev || (ev.once !== false && state.seen[ev.id])) return showNext();
    openEvent(ev);
  }
  function openEvent(ev) {
    state.busy = true;
    state.eventLock = true;
    state.seen[ev.id] = true;
    if (ev.once === false) state.cooldowns[ev.id] = state.turn + 6;
    var choices = ev.choices.map(function (ch, i) {
      var badge = ch.check ? '<span class="need">' + esc(ch.check.label || "Проверка") + "</span>" : "";
      var mg = (ch.effects && ch.effects.minigame) || ch.minigame;
      if (mg) badge = '<span class="need">Интерактивная сцена</span>' + badge;
      return '<button type="button" class="choice" data-choice="' + i + '">' + badge + esc(ch.text) + "</button>";
    }).join("");
    $("modal-root").innerHTML = '<div class="modal-back"><div class="modal"><div class="headline"><div class="icon">' + GFX.icon(ev.icon || "star") + "</div><div><p class=\"eyebrow\">" + state.year + "</p><h3>" + esc(ev.title) + '</h3></div></div><div class="scene">' + GFX.scene(sceneFor(ev)) + '</div><p>' + fill(ev.text) + '</p><div class="choices">' + choices + "</div></div></div>";
    render();
    $("modal-root").onclick = function (e) {
      var btn = e.target.closest("[data-choice]");
      if (!btn) return;
      var choice = ev.choices[+btn.getAttribute("data-choice")];
      resolveChoice(choice);
    };
  }
  function sceneFor(ev) {
    var tags = ev.tags || [];
    if (tags.indexOf("prison") >= 0) return "prison";
    if (tags.indexOf("love") >= 0) return "wedding";
    if (tags.indexOf("health") >= 0) return "hospital";
    if (tags.indexOf("school") >= 0) return "university";
    if (tags.indexOf("crime") >= 0) return "casino";
    if (tags.indexOf("politics") >= 0) return "court";
    if (tags.indexOf("fame") >= 0) return "stage";
    if (ev.icon === "sport") return "stadium";
    return "citynight";
  }
  function resolveChoice(choice) {
    var effects = choice.effects || {};
    var mg = choice.minigame || effects.minigame;
    function after(bundle, res) {
      applyBundle(bundle, res);
      if (state.dead) return;
      showNext();
    }
    if (mg) {
      var skillName = effects.skill || choice.skill;
      var skillVal = typeof skillName === "number" ? skillName : (state.skills[skillName] || 20);
      if (state.items.picks && mg === "safe") skillVal += 12;
      MINIGAMES.open(mg, { skill: skillVal, stake: 8000 + (state.skills.crime || 0) * 120 }, function (res) {
        after(res.win ? (effects.success || choice.success || {}) : (effects.fail || choice.fail || {}), res);
      });
      return;
    }
    if (choice.check) {
      var ok = rollCheck(choice.check);
      log(ok ? "Проверка пройдена." : "Проверка не сдалась.", ok ? "good" : "bad");
      after(ok ? (choice.success || effects) : (choice.fail || { stress: 3, log: "Не вышло." }));
      return;
    }
    after(effects);
  }

  function bar(label, value, invert) {
    var v = clamp(value, 0, 100);
    var score = invert ? 100 - v : v;
    var cls = score < 32 ? "bad" : score < 60 ? "mid" : "good";
    if (invert) cls += " stress";
    return '<div class="stat"><span>' + label + '</span><div class="bar ' + cls + '"><i style="width:' + v + '%"></i></div><b>' + Math.round(v) + "</b></div>";
  }

  function render() {
    if (!state) return;
    $("screen-menu").classList.add("hidden");
    $("screen-create").classList.add("hidden");
    $("screen-game").classList.remove("hidden");
    $("btn-year").disabled = !!state.busy;
    $("btn-half").disabled = !!state.busy;
    $("top-stats").innerHTML = "<span><b>" + esc(fullName()) + "</b></span><span>" + ageLabel() + "</span><span>" + esc(country().name) + "</span><span>" + money(state.money) + "</span><span>капитал " + money(netWorth()) + "</span>";
    $("ticker").textContent = state.market.headline || "";
    var expr = GFX.expressionOf(state.stats.happiness, state.stats.stress);
    $("hero").innerHTML = '<div class="portrait">' + GFX.avatar({
      age: state.age, gender: state.gender, look: state.look, happiness: state.stats.happiness,
      stress: state.stats.stress, outfit: outfitOf(), crown: crownOn(), chain: chainOn(), expression: expr
    }) + "</div><h2>" + esc(state.name) + "</h2><p class=\"muted\">" + esc(state.traits.map(function (id) { return traitById(id).name; }).join(" · ")) + "</p>" +
      STATS.map(function (s) { return bar(s[1], state.stats[s[0]], s[2]); }).join("") +
      '<p class="fine">Бойцовский рейтинг ' + Math.round(state.combat) + (state.prison ? " · срок " + state.prison.years + " г." : "") + (state.heat ? " · жар " + Math.round(state.heat) : "") + "</p>";
    var html = "";
    if (state.tab === "life") html = viewLife();
    if (state.tab === "career") html = viewCareer();
    if (state.tab === "activities") html = viewActivities();
    if (state.tab === "relations") html = viewRelations();
    if (state.tab === "assets") html = viewAssets();
    if (state.tab === "market") html = viewMarket();
    $("panel").innerHTML = html;
    document.querySelectorAll("#tabs button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === state.tab);
    });
  }

  function viewLife() {
    var skills = Object.keys(SKILL_NAMES).map(function (k) { return bar(SKILL_NAMES[k], state.skills[k], false); }).join("");
    var chips = WORLD.achievements.map(function (a) {
      var on = state.achievements.indexOf(a.id) >= 0;
      return '<span class="tag' + (on ? " on" : "") + '" title="' + esc(a.desc) + '">' + esc(a.name) + "</span>";
    }).join("");
    var ill = state.conditions.map(function (c) { return esc(diseaseById(c.id).name); }).join(", ") || "нет";
    var dyn = state.dynasty.map(function (d) { return esc(d.name) + " — " + esc(d.title); }).join("<br>") || "Вы первый в этой записи.";
    var logHtml = state.log.slice(-70).reverse().map(function (row) {
      return '<div class="log-item ' + row.kind + '"><span class="when">' + row.year + "</span>" + esc(row.text) + "</div>";
    }).join("");
    return '<div><h3>Лента жизни</h3><p class="muted">Болезни: ' + ill + ". Успеваемость: " + state.education.gpa.toFixed(1) + ". Образ жизни: " + ["скромный", "обычный", "щедрый"][state.lifestyle === 0.7 ? 0 : state.lifestyle > 1.2 ? 2 : 1] + '.</p><div class="btn-row"><button type="button" data-act="life-style" data-arg="0.7">Скромно</button><button type="button" data-act="life-style" data-arg="1">Обычно</button><button type="button" data-act="life-style" data-arg="1.6">Напоказ</button><button type="button" data-act="will">Завещание</button></div></div>' +
      '<div class="tags">' + chips + "</div><h3>Навыки</h3><div class=\"skills\">" + skills + "</div><h3>Династия</h3><p>" + dyn + "</p><h3>Журнал</h3><div class=\"log\">" + logHtml + "</div>";
  }

  function viewCareer() {
    if (state.prison) return '<div class="alert">Срок идёт. Карьера ждёт освобождения. Тюремные действия — во вкладке занятий.</div>' + ladderHtml();
    var now = "";
    if (state.job) {
      var rank = rankById(state.job.rank);
      now = '<div class="card"><h3>' + esc(rank.title) + "</h3><p>" + esc(rank.blurb) + "</p><div class=\"kv\"><span>" + esc(state.job.employer) + "</span><b>" + money(rank.pay * country().wage) + "/год</b></div><div class=\"kv\"><span>Эффективность</span><b>" + Math.round(state.job.performance) + "</b></div><div class=\"kv\"><span>Лет на ступени</span><b>" + state.job.years.toFixed(1) + "</b></div><div class=\"btn-row\"><button type=\"button\" data-act=\"work-hard\">Пахать</button><button type=\"button\" data-act=\"slack\">Схалтурить</button><button type=\"button\" data-act=\"sabotage\">Подсидеть</button><button type=\"button\" data-act=\"raise\">Просить премию</button><button type=\"button\" data-act=\"quit\" class=\"danger\">Уволиться</button></div>" + branchActions() + "</div>";
    } else now = '<div class="card"><h3>Без контракта</h3><p class="muted">Ниже ступени, куда вас пускают прямо сейчас. Собеседование решает не анкета, а ответы.</p></div>';
    return now + offersHtml() + ladderHtml() + businessHtml() + politicsHtml();
  }
  function branchActions() {
    if (!state.job) return "";
    var b = state.job.branch;
    if (b === "crime") return '<div class="btn-row"><button type="button" data-act="racket">Сбор доли</button><button type="button" data-act="heist">Дело</button></div>';
    if (b === "medicine") return '<div class="btn-row"><button type="button" data-act="operate">Операция</button></div>';
    if (b === "sports") return '<div class="btn-row"><button type="button" data-act="match">Матч</button><button type="button" data-act="dope" class="danger">Серая схема</button></div>';
    if (b === "finance") return '<div class="btn-row"><button type="button" data-act="session">Торговая сессия</button></div>';
    if (b === "show") return '<div class="btn-row"><button type="button" data-act="album">Выпустить работу</button><button type="button" data-act="scandal">Гасить скандал</button></div>';
    if (b === "law") return '<div class="btn-row"><button type="button" data-act="case">Вести дело</button></div>';
    if (b === "politics") return '<div class="btn-row"><button type="button" data-act="campaign">Кампания</button><button type="button" data-act="debate">Дебаты</button><button type="button" data-act="law-social">Социальный закон</button><button type="button" data-act="law-business">Закон для бизнеса</button><button type="button" data-act="corrupt" class="danger">Теневая схема</button></div>';
    if (b === "it") return '<div class="btn-row"><button type="button" data-act="ship">Выпустить фичу</button><button type="button" data-act="breach" class="danger">Теневой контракт</button></div>';
    return "";
  }
  function offersHtml() {
    var ranks = openRanks();
    if (!ranks.length) return "";
    return '<h3>Открытые двери</h3><div class="card-grid">' + ranks.map(function (r) {
      var gate = meets(r);
      return '<div class="card"><b>' + esc(r.title) + "</b><p class=\"fine\">" + esc(r.blurb) + "</p><p class=\"muted\">" + money(r.pay * country().wage) + "/год" + (gate.ok ? "" : " · " + esc(gate.why)) + '</p><button type="button" data-act="apply" data-arg="' + r.id + '"' + (gate.ok ? "" : " disabled") + ">Собеседование</button></div>";
    }).join("") + "</div>";
  }
  function ladderHtml() {
    var branches = state.job ? [branchById(state.job.branch)] : CAREERS.branches;
    return branches.map(function (b) {
      return '<h3>' + esc(b.name) + '</h3><div class="ladder">' + b.ranks.map(function (r) {
        var cls = "rank";
        if (state.job && state.job.rank === r.id) cls += " now";
        return '<div class="' + cls + '"><b>' + esc(r.title) + "</b> · " + money(r.pay * country().wage) + '<div class="fine">' + esc(r.blurb) + "</div></div>";
      }).join("") + "</div>";
    }).join("");
  }
  function businessHtml() {
    if (state.age < 18) return "";
    if (!state.business) {
      return '<h3>Своя компания</h3><div class="card-grid">' + CAREERS.businesses.map(function (b) {
        return '<div class="card"><div class="scene">' + GFX.scene(b.scene) + "</div><b>" + esc(b.name) + "</b><p class=\"fine\">" + esc(b.blurb) + "</p><p>" + money(b.cost) + '</p><button type="button" data-act="found" data-arg="' + b.id + '"' + (state.money < b.cost ? " disabled" : "") + ">Основать</button></div>";
      }).join("") + "</div>";
    }
    var b = state.business;
    var def = CAREERS.businesses.filter(function (x) { return x.id === b.type; })[0];
    return '<h3>' + esc(def.name) + '</h3><div class="card"><div class="scene">' + GFX.scene(def.scene) + '</div><div class="kv"><span>Оценка</span><b>' + money(businessValue()) + '</b></div><div class="kv"><span>Касса</span><b>' + money(b.cash) + '</b></div><div class="kv"><span>Качество / репутация</span><b>' + Math.round(b.quality) + " / " + Math.round(b.reputation) + "</b></div><label>Маркетинг " + b.marketing + '<input class="slider" data-act="biz" data-arg="marketing" type="range" min="5" max="90" value="' + b.marketing + '"></label><label>Зарплаты ' + b.payroll + '<input class="slider" data-act="biz" data-arg="payroll" type="range" min="5" max="90" value="' + b.payroll + '"></label><label>Исследования ' + b.rnd + '<input class="slider" data-act="biz" data-arg="rnd" type="range" min="5" max="90" value="' + b.rnd + '"></label><div class="btn-row"><button type="button" data-act="invest">Влить ' + money(10000) + '</button><button type="button" data-act="dividend">Забрать дивиденд</button><button type="button" data-act="hire-staff">Нанять</button><button type="button" data-act="ipo">IPO</button><button type="button" data-act="sell-biz" class="danger">Продать</button></div><p class="fine">Ползунки — доли внимания, не бухгалтерия до копейки. Год пересчитает выручку.</p></div>';
  }
  function politicsHtml() {
    if (!state.politics) return "";
    return '<h3>Рейтинг власти</h3><div class="card">' + bar("Одобрение", state.politics.approval, false) + '<p class="fine">Коррупционный след: ' + state.politics.corruption + ". Законы: " + (state.politics.laws.join(", ") || "пока нет") + "</p></div>";
  }

  function viewActivities() {
    if (state.prison) return prisonView();
    var edu = CAREERS.educations.map(function (ed) {
      var ok = canStudy(ed);
      return '<div class="card"><b>' + esc(ed.name) + "</b><p class=\"fine\">" + esc(ed.blurb) + "</p><p class=\"muted\">" + ed.years + " г. · " + money(ed.cost) + "/год</p><button type=\"button\" data-act=\"enroll\" data-arg=\"" + ed.id + "\"" + (ok ? "" : " disabled") + ">Поступить</button></div>";
    }).join("");
    var vac = WORLD.vacations.map(function (v) {
      return '<button type="button" data-act="vacation" data-arg="' + v.id + '">' + esc(v.name) + " · " + money(v.cost) + "</button>";
    }).join("");
    var countries = WORLD.countries.map(function (c) {
      return '<button type="button" data-act="move" data-arg="' + c.id + '">' + esc(c.name) + "</button>";
    }).join("");
    return '<h3>Учёба</h3><p class="muted">' + (state.education.current ? "Сейчас: " + esc(eduById(state.education.current.id).name) + " · осталось " + state.education.current.left + " г." : "Свободны от программы.") + '</p><div class="card-grid">' + edu + '</div><div class="btn-row"><button type="button" data-act="read" data-arg="intelligence">Читать науку</button><button type="button" data-act="read" data-arg="finance">Читать бизнес</button><button type="button" data-act="read" data-arg="law">Читать право</button><button type="button" data-act="read" data-arg="creative">Читать прозу</button>' + (state.age < 18 ? '<button type="button" data-act="club" data-arg="sport">Кружок спорта</button><button type="button" data-act="club" data-arg="code">Кружок кода</button><button type="button" data-act="club" data-arg="music">Музыка</button><button type="button" data-act="club" data-arg="chess">Шахматы</button>' : "") + '</div>' +
      '<h3>Тело и голова</h3><div class="btn-row"><button type="button" data-act="clinic">Поликлиника</button><button type="button" data-act="therapy">Психотерапевт</button><button type="button" data-act="rehab">Реабилитация</button><button type="button" data-act="gym" data-arg="weights">Силовые</button><button type="button" data-act="gym" data-arg="cardio">Кардио</button><button type="button" data-act="martial" data-arg="box">Бокс</button><button type="button" data-act="martial" data-arg="mma">ММА</button><button type="button" data-act="martial" data-arg="judo">Дзюдо</button><button type="button" data-act="plastic" data-arg="nose">Ринопластика</button><button type="button" data-act="plastic" data-arg="lipo">Липосакция</button><button type="button" data-act="glasses">Очки</button><button type="button" data-act="beard">Борода / сбрить</button><button type="button" data-act="tattoo">Тату</button></div>' +
      '<h3>Банк и азарт</h3><div class="btn-row"><button type="button" data-act="deposit">Вклад 1000$</button><button type="button" data-act="withdraw">Снять вклад</button><button type="button" data-act="loan">Кредит</button><button type="button" data-act="blackjack">Блэкджек</button><button type="button" data-act="roulette">Рулетка</button><button type="button" data-act="slots">Слоты</button><button type="button" data-act="lotto">Лотерея</button></div><p class="fine">Вклад: ' + money(state.deposit) + ". Долги: " + state.loans.length + ".</p>" +
      '<h3>Город</h3><div class="btn-row">' + vac + '<button type="button" data-act="clubnight">Ночной клуб</button><button type="button" data-act="charity">Благотворительность</button><button type="button" data-act="black">Чёрный рынок</button></div><h3>Переезд</h3><div class="btn-row">' + countries + "</div>";
  }
  function canStudy(ed) {
    if (state.age < 17 || state.prison) return false;
    if (state.education.current) return false;
    if (state.education.completed.indexOf(ed.id) >= 0) return false;
    if (state.stats.intelligence < (ed.reqInt || 0)) return false;
    if (ed.requires && ed.requires.some(function (id) { return state.education.completed.indexOf(id) < 0; })) return false;
    if (ed.requiresAnyBachelor && !state.education.completed.some(function (id) { return /bachelor|med_/.test(id); })) return false;
    return state.money >= ed.cost * 0.25 || state.stats.intelligence >= 78;
  }
  function prisonView() {
    return '<div class="alert">Тюрьма. Уважение: ' + Math.round(state.prison.respect) + ". Осталось лет: " + state.prison.years + (state.prison.gang ? ". Вы в компании двора." : ".") + '</div><div class="scene">' + GFX.scene("prison") + '</div><div class="btn-row"><button type="button" data-act="p-work">Двор и железо</button><button type="button" data-act="p-gang">Тюремная компания</button><button type="button" data-act="p-library">Библиотека</button><button type="button" data-act="p-riot" class="danger">Бунт</button><button type="button" data-act="p-escape" class="danger">Побег</button><button type="button" data-act="p-appeal">Апелляция</button></div>';
  }

  function viewRelations() {
    var cards = state.relationships.filter(function (r) { return r.alive && r.role !== "memory"; }).map(function (r) {
      return '<div class="person"><div class="mini">' + GFX.avatar({ age: r.age, gender: r.gender, look: r.appearance, happiness: r.relation, stress: 30, outfit: r.age < 13 ? "kid" : "casual" }) + '</div><div><b>' + esc(r.name + " " + r.surname) + "</b><div class=\"fine\">" + esc(r.role) + " · " + Math.floor(r.age) + " · " + esc(r.job) + "</div>" + bar("Отношения", r.relation, false) + '<div class="fine">' + esc(r.traits.join(", ")) + " · " + money(r.money) + '</div><div class="btn-row"><button type="button" data-act="talk" data-arg="' + r.id + '">Говорить</button><button type="button" data-act="gift" data-arg="' + r.id + '">Подарок</button><button type="button" data-act="dinner" data-arg="' + r.id + '">Ужин</button><button type="button" data-act="ask" data-arg="' + r.id + '">Просить деньги</button><button type="button" data-act="argue" data-arg="' + r.id + '">Ссориться</button>' + (r.role !== "partner" && r.role !== "child" && r.role !== "parent" && state.age >= 18 ? '<button type="button" data-act="flirt" data-arg="' + r.id + '">Сблизиться</button>' : "") + "</div></div></div>";
    }).join("");
    var familyActs = "";
    if (state.age >= 18) familyActs = '<div class="btn-row"><button type="button" data-act="seek">Искать людей</button><button type="button" data-act="propose"' + (state.civil === "single" ? " disabled" : "") + '>Предложение</button><button type="button" data-act="wedding">Свадьба</button><button type="button" data-act="baby">Ребёнок</button><button type="button" data-act="cheat"' + (state.civil !== "married" ? " disabled" : "") + '>Измена</button><button type="button" data-act="divorce" class="danger"' + (state.civil !== "married" ? " disabled" : "") + ">Развод</button></div>";
    return "<h3>Круг</h3>" + familyActs + '<div class="people">' + (cards || "<p>Пока никого.</p>") + "</div>";
  }

  function viewAssets() {
    var ownedP = state.properties.map(function (p) {
      var def = propDef(p.id);
      return '<div class="asset"><div class="scene">' + GFX.scene(def.scene) + "</div><b>" + esc(def.name) + (p.home ? " · дом" : " · аренда") + "</b><p>Оценка " + money(assetValue(p)) + " · ремонт " + Math.round((p.reno || 0) * 100) + '%</p><div class="btn-row"><button type="button" data-act="live" data-arg="' + p.uid + '">Жить здесь</button><button type="button" data-act="reno" data-arg="' + p.uid + '">Ремонт</button><button type="button" data-act="sell-prop" data-arg="' + p.uid + '">Продать</button></div></div>';
    }).join("");
    var shop = WORLD.properties.map(function (def) {
      return '<div class="asset"><div class="scene">' + GFX.scene(def.scene) + "</div><b>" + esc(def.name) + "</b><p class=\"fine\">Комфорт " + def.comfort + " · аренда " + money(def.rent) + "/год</p><p>" + money(def.price) + '</p><button type="button" data-act="buy-prop" data-arg="' + def.id + '"' + (state.money < def.price ? " disabled" : "") + ">Купить</button></div>";
    }).join("");
    var cars = WORLD.vehicles.map(function (def) {
      return '<div class="asset"><div class="scene">' + GFX.scene(def.scene) + "</div><b>" + esc(def.name) + "</b><p>" + money(def.price) + '</p><button type="button" data-act="buy-veh" data-arg="' + def.id + '"' + (state.money < def.price ? " disabled" : "") + ">Купить</button></div>";
    }).join("");
    var ownedV = state.vehicles.map(function (v) {
      var def = vehDef(v.id);
      return '<div class="kv"><span>' + esc(def.name) + '</span><button type="button" data-act="sell-veh" data-arg="' + v.uid + '">Продать</button></div>';
    }).join("");
    return "<h3>Ваше</h3>" + (ownedP || "<p class=\"muted\">Крыши пока нет.</p>") + ownedV + '<h3>Недвижимость</h3><div class="asset-grid">' + shop + '</div><h3>Транспорт</h3><div class="asset-grid">' + cars + '</div><h3>Аукцион</h3><div class="btn-row"><button type="button" data-act="auction">Выставить лот</button></div><p class="fine">' + (state.luxury.map(esc).join(", ") || "Редких вещей нет.") + "</p>";
  }

  function viewMarket() {
    var rows = WORLD.market.map(function (a) {
      var hist = state.market.history[a.id] || [a.price];
      var pos = state.portfolio.filter(function (p) { return p.id === a.id; })[0];
      return '<div class="stock"><b>' + esc(a.name) + "</b> · " + esc(a.kind) + '<div class="chart">' + GFX.spark(hist) + '</div><div class="kv"><span>Цена</span><b>' + money(hist[hist.length - 1]) + '</b></div><div class="fine">Позиция: ' + (pos ? pos.qty + " @ " + money(pos.avg) : "нет") + '</div><div class="btn-row"><button type="button" data-act="mbuy" data-arg="' + a.id + '">Купить</button><button type="button" data-act="msell" data-arg="' + a.id + '">Продать</button><button type="button" data-act="mshort" data-arg="' + a.id + '">Шорт</button><button type="button" data-act="mcover" data-arg="' + a.id + '">Закрыть шорт</button></div></div>';
    }).join("");
    return '<div class="btn-row"><button type="button" data-act="lev" data-arg="1">Плечо 1×</button><button type="button" data-act="lev" data-arg="2">2×</button><button type="button" data-act="lev" data-arg="3">3×</button><span class="tag">Сейчас ' + state.leverage + '×</span></div><p class="muted">' + esc(state.market.headline) + '</p><div class="card-grid">' + rows + "</div>";
  }

  function act(name, arg) {
    if (!state || state.dead) return;
    if (state.busy && name !== "tab") return;
    SFX.play("click");
    if (name === "tab") { state.tab = arg; render(); return; }
    if (name === "life-style") { state.lifestyle = +arg; log("Образ жизни изменён.", "info"); render(); return; }
    if (name === "will") return openWill();
    if (name === "apply") return startInterview(arg);
    if (name === "quit") { loseJob("Вы уходите сами."); render(); return; }
    if (name === "work-hard") { addStat("stress", 7); if (state.job) state.job.performance = clamp(state.job.performance + 8, 0, 100); addSkill(BRANCH_SKILL[state.job.branch], 2); log("Смена выжата досуха.", "info"); render(); return; }
    if (name === "slack") { addStat("stress", -4); addStat("happiness", 2); if (state.job) state.job.performance = clamp(state.job.performance - 7, 0, 100); log("День прошёл мимо задач.", "info"); render(); return; }
    if (name === "sabotage") { addStat("karma", -6); if (state.job) state.job.performance = clamp(state.job.performance + 5, 0, 100); if (Math.random() < 0.35) { addStat("stress", 6); log("Подсиживание замечают.", "bad"); } else log("Чужой промах становится вашим шагом.", "crime"); render(); return; }
    if (name === "raise") {
      if (state.job && state.job.performance > 68) { addMoney(rankById(state.job.rank).pay * 0.08); log("Премия подписана.", "money"); }
      else { addStat("stress", 3); log("Премию откладывают.", "bad"); }
      render(); return;
    }
    if (name === "racket") return crimeRacket();
    if (name === "heist" || name === "breach") return runScene(name === "heist" ? "safe" : "safe", "crime", 15000);
    if (name === "operate") return runScene("surgery", "medicine", 0, function (res) { if (state.job) state.job.performance += res.win ? 8 : -6; addSkill("medicine", res.win ? 4 : 1); addStat("stress", 5); });
    if (name === "match") return sportMatch();
    if (name === "dope") return dope();
    if (name === "session") return runScene("trade", "finance", 6000);
    if (name === "album") { addSkill("creative", 4); addStat("fame", 4); addMoney(2000 + state.stats.fame * 40); log("Работа выходит в люди.", "epic"); render(); return; }
    if (name === "scandal") { addStat("fame", -3); addStat("stress", -4); addMoney(-1000); log("Команда тушит заголовок.", "info"); render(); return; }
    if (name === "case") return runScene("negotiate", "law", 4000, function (res) { if (state.job) state.job.performance += res.win ? 7 : -3; addSkill("law", 2); });
    if (name === "campaign") { addMoney(-2000); addStat("stress", 4); if (state.politics) state.politics.approval = clamp(state.politics.approval + 6, 0, 100); log("Кампания шумит на районе.", "info"); render(); return; }
    if (name === "debate") return runScene("debate", "charisma", 0, function (res) { if (state.politics) state.politics.approval = clamp(state.politics.approval + (res.win ? 10 : -6), 0, 100); addStat("fame", res.win ? 4 : 1); });
    if (name === "law-social") return passLaw("social");
    if (name === "law-business") return passLaw("business");
    if (name === "corrupt") return corrupt();
    if (name === "ship") { if (state.job) state.job.performance = clamp(state.job.performance + 6, 0, 100); addSkill("programming", 3); addStat("stress", 3); log("Фича доезжает до пользователей.", "good"); render(); return; }
    if (name === "found") return foundBiz(arg);
    if (name === "biz") { if (state.business) state.business[arg] = +document.querySelector('[data-arg="' + arg + '"]').value; return; }
    if (name === "invest") { if (state.money >= 10000 && state.business) { addMoney(-10000); state.business.cash += 10000; state.business.quality += 2; } render(); return; }
    if (name === "dividend") { if (state.business && state.business.cash > 0) { var take = state.business.cash * 0.5; state.business.cash -= take; addMoney(take); } render(); return; }
    if (name === "hire-staff") { if (state.business) { state.business.staff += 1; addMoney(-3000); } render(); return; }
    if (name === "ipo") { tryIpo(false); render(); return; }
    if (name === "sell-biz") { if (state.business) { addMoney(businessValue() * 0.78); log("Компания продана.", "money"); state.business = null; } render(); return; }
    if (name === "enroll") return enroll(arg);
    if (name === "read") { addStat(arg === "intelligence" ? "intelligence" : "happiness", 1); addSkill(arg === "intelligence" ? "medicine" : arg, 2); addStat("stress", -2); log("Вечер с книгой.", "good"); render(); return; }
    if (name === "club") { if (state.education.clubs.indexOf(arg) < 0) state.education.clubs.push(arg); log("Кружок записан.", "good"); render(); return; }
    if (name === "clinic") return clinic();
    if (name === "therapy") { addMoney(-400); addStat("stress", -14); addStat("happiness", 6); log("Час терапии.", "good"); render(); return; }
    if (name === "rehab") { if (!state.conditions.some(function (c) { return c.id === "addiction"; })) { toast("Зависимости в карте нет."); return; } addMoney(-4000); cure("addiction"); addStat("health", 8); log("Программа пройдена.", "good"); render(); return; }
    if (name === "gym") return gym(arg);
    if (name === "martial") { addSkill("sports", 3); state.combat = clamp(state.combat + 4, 0, 100); addStat("stress", -3); addMoney(-80); log("Зал единоборств.", "good"); render(); return; }
    if (name === "plastic") return plastic(arg);
    if (name === "glasses") { state.look.glasses = true; addStat("looks", 2); addMoney(-200); render(); return; }
    if (name === "beard") { if (state.gender === "m" && state.age > 16) state.look.beard = !state.look.beard; render(); return; }
    if (name === "tattoo") { state.look.tattoo = true; addStat("fame", 1); addMoney(-300); render(); return; }
    if (name === "deposit") { if (state.money >= 1000) { addMoney(-1000); state.deposit += 1000; } render(); return; }
    if (name === "withdraw") { addMoney(state.deposit); state.deposit = 0; render(); return; }
    if (name === "loan") return takeLoan();
    if (name === "blackjack") return blackjack();
    if (name === "roulette") return roulette();
    if (name === "slots") return slots();
    if (name === "lotto") return lottery();
    if (name === "vacation") return vacation(arg);
    if (name === "clubnight") return nightClub();
    if (name === "charity") return charity();
    if (name === "black") return blackMarket();
    if (name === "move") return emigrate(arg);
    if (name === "p-work") { addSkill("sports", 3); state.prison.respect += 3; addStat("stress", -2); log("Железо во дворе.", "info"); render(); return; }
    if (name === "p-gang") { state.prison.gang = true; state.prison.respect += 8; addStat("karma", -3); log("Двор принимает вас.", "crime"); render(); return; }
    if (name === "p-library") { addStat("intelligence", 1); addSkill("law", 2); log("Тюремная библиотека.", "good"); render(); return; }
    if (name === "p-riot") { addStat("health", -8); state.prison.years += 1; state.prison.respect += 6; log("Бунт задавлен.", "bad"); render(); return; }
    if (name === "p-escape") return runScene("escape", "crime", 0, function (res) { if (res.win) releasePrison(true); else { state.prison.years += 2; addStat("health", -6); log("Побег сорван.", "bad"); } });
    if (name === "p-appeal") return appeal();
    if (name === "talk") return relate(arg, 4, 0, "Разговор согревает.");
    if (name === "gift") return relate(arg, 8, -250, "Подарок принят.");
    if (name === "dinner") return relate(arg, 6, -180, "Ужин удался.");
    if (name === "ask") return askMoney(arg);
    if (name === "argue") return relate(arg, -10, 0, "Ссора оставляет оскомину.");
    if (name === "flirt") return flirt(arg);
    if (name === "seek") { if (state.age >= 16) makePerson({ role: "friend", relation: irand(30, 55), age: Math.max(8, state.age + irand(-2, 3)) }); render(); return; }
    if (name === "propose") return propose();
    if (name === "wedding") return wedding();
    if (name === "baby") { if (state.civil === "single") { toast("Сначала отношения."); return; } addMoney(-1200); haveChild(); render(); return; }
    if (name === "cheat") return cheat();
    if (name === "divorce") { divorceNow("court"); render(); return; }
    if (name === "buy-prop") return buyProp(arg);
    if (name === "sell-prop") return sellProp(arg);
    if (name === "live") { state.properties.forEach(function (p) { p.home = p.uid === arg; }); render(); return; }
    if (name === "reno") return renovate(arg);
    if (name === "buy-veh") return buyVeh(arg);
    if (name === "sell-veh") return sellVeh(arg);
    if (name === "auction") return auction();
    if (name === "mbuy") return trade("buy", arg);
    if (name === "msell") return trade("sell", arg);
    if (name === "mshort") return trade("short", arg);
    if (name === "mcover") return trade("cover", arg);
    if (name === "lev") { state.leverage = +arg; toast("Плечо " + arg + "×"); render(); return; }
  }

  function relate(id, delta, cost, text) {
    var p = personById(id);
    if (!p) return;
    if (cost && state.money + cost < 0 && cost < 0) { toast("Не хватает денег."); return; }
    if (cost) addMoney(cost);
    p.relation = clamp(p.relation + delta, 0, 100);
    addStat("happiness", delta > 0 ? 2 : -2);
    log(text, delta > 0 ? "love" : "bad");
    render();
  }
  function askMoney(id) {
    var p = personById(id);
    if (!p) return;
    if (p.relation > 60 && p.money > 400 && p.traits.indexOf("greedy") < 0) {
      var sum = Math.min(p.money * 0.25, 2500);
      p.money -= sum;
      p.relation -= 6;
      addMoney(sum);
      log(p.name + " даёт " + money(sum) + ".", "money");
    } else {
      p.relation -= 4;
      log(p.name + " отказывает.", "bad");
    }
    render();
  }
  function flirt(id) {
    if (state.civil === "married") { toast("Сначала разберитесь с браком."); return; }
    var p = personById(id);
    if (!p || p.age < 18 || state.age < 18) return;
    p.relation += 8;
    if (p.relation > 55) {
      if (partner() && partner().id !== p.id) partner().role = "ex";
      p.role = "partner";
      state.partnerId = p.id;
      state.civil = "dating";
      log("Вы встречаетесь с " + p.name + ".", "love");
    }
    render();
  }
  function propose() {
    var p = partner();
    if (!p) return toast("Некому делать предложение.");
    if (p.relation < 68) { p.relation -= 5; log("Предложение звучит рано.", "bad"); render(); return; }
    state.civil = "engaged";
    p.relation = clamp(p.relation + 10, 0, 100);
    log("Вы помолвлены.", "love");
    render();
  }
  function wedding() {
    if (state.civil !== "engaged" && state.civil !== "dating") return toast("Сначала помолвка.");
    modal('<h3>Свадьба</h3><p>Бюджет и контракт меняют и праздник, и будущий раздел.</p><div class="btn-row"><button type="button" data-w="2000">Камерно</button><button type="button" data-w="15000">Банкет</button><button type="button" data-w="80000">На весь город</button></div><label><input type="checkbox" id="prenup"> Брачный договор</label>', function (e) {
      var b = e.target.closest("[data-w]");
      if (!b) return;
      var cost = +b.getAttribute("data-w");
      if (state.money < cost) return toast("Бюджет не сходится.");
      addMoney(-cost);
      state.civil = "married";
      state.flags.prenup = $("prenup").checked;
      if (partner()) partner().relation = 90;
      state.counters.weddings += 1;
      addStat("happiness", 12);
      addStat("fame", cost > 20000 ? 6 : 1);
      log("Свадьба сыграна.", "love");
      SFX.play("wedding");
      closeModal();
    });
  }
  function cheat() {
    if (state.civil !== "married") return;
    addStat("karma", -6);
    addStat("stress", 6);
    if (Math.random() < 0.45) {
      if (partner()) partner().relation = clamp(partner().relation - 25, 0, 100);
      state.flags.rocky = true;
      log("Измену замечают.", "bad");
    } else log("Тайна пока держится. Это тоже груз.", "crime");
    render();
  }

  function startInterview(rankId) {
    var rank = rankById(rankId);
    var gate = meets(rank);
    if (!gate.ok) return toast(gate.why);
    var bank = CAREERS.interviews[rank.branch] || CAREERS.interviews.it;
    var questions = bank.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    var html = '<h3>' + esc(rank.title) + '</h3><form id="iv">';
    questions.forEach(function (q, qi) {
      html += "<p><b>" + esc(q.q) + "</b></p>";
      q.a.forEach(function (ans, ai) {
        html += '<label><input type="radio" name="q' + qi + '" value="' + ai + '"> ' + esc(ans) + "</label>";
      });
    });
    html += '<button class="primary" type="submit">Ответить</button><button type="button" data-close="1">Уйти</button></form>';
    modal(html, function (e) {
      if (e.target && e.target.id === "close-m") return;
    });
    $("iv").onsubmit = function (e) {
      e.preventDefault();
      var score = 0;
      questions.forEach(function (q, qi) {
        var node = document.querySelector('input[name="q' + qi + '"]:checked');
        if (node && +node.value === q.ok) score += 1;
      });
      var skill = state.skills[BRANCH_SKILL[rank.branch]] || 0;
      if (score >= 2 || (score === 1 && skill > 70)) {
        hire(rank);
        closeModal();
      } else {
        addStat("stress", 4);
        log("Собеседование на «" + rank.title + "» не берёт.", "bad");
        closeModal();
      }
    };
  }

  function runScene(kind, skill, stake, after) {
    state.busy = true;
    MINIGAMES.open(kind, { skill: state.skills[skill] || 20, stake: stake }, function (res) {
      state.busy = false;
      if (res.money) addMoney(res.money);
      if (res.log) log(res.log, res.win ? "good" : "bad");
      if (kind === "safe" && res.win) state.counters.heists += 1;
      if (kind === "escape" && !res.win && state.prison) { /* handled by caller if provided */ }
      if (after) after(res);
      render();
    });
  }
  function crimeRacket() {
    var pay = 2000 + (state.skills.crime || 0) * 40;
    addMoney(pay);
    state.heat = clamp(state.heat + 7, 0, 100);
    addStat("karma", -4);
    if (Math.random() < 0.2 * country().police) imprison(irand(1, 3));
    else log("Доля приходит конвертом.", "crime");
    render();
  }
  function sportMatch() {
    var power = state.skills.sports + state.stats.health / 5 - (state.conditions.length ? 15 : 0);
    var win = power + rand(-20, 20) > 70;
    if (state.job) state.job.performance = clamp(state.job.performance + (win ? 7 : -4), 0, 100);
    addMoney(win ? 5000 : 500);
    addStat("fame", win ? 3 : 0);
    if (Math.random() < 0.12) inflict("injury");
    log(win ? "Матч ваш." : "Матч уходит сопернику.", win ? "good" : "bad");
    render();
  }
  function dope() {
    if (Math.random() < 0.35) {
      state.flags.doping_ban = true;
      if (state.job) state.job.performance -= 15;
      addStat("fame", -10);
      log("Проба положительная.", "bad");
    } else {
      if (state.job) state.job.performance += 10;
      addStat("health", -4);
      log("Схема пока не всплыла.", "crime");
    }
    render();
  }
  function passLaw(kind) {
    if (!state.politics) state.politics = { approval: 40, laws: [], corruption: 0 };
    if (state.politics.laws.indexOf(kind) < 0) state.politics.laws.push(kind);
    state.politics.approval = clamp(state.politics.approval + (kind === "social" ? 5 : -2), 0, 100);
    addStat("karma", kind === "social" ? 4 : -2);
    log(kind === "social" ? "Социальный закон подписан." : "Деловой закон подписан.", "epic");
    render();
  }
  function corrupt() {
    addMoney(20000);
    addStat("karma", -10);
    state.heat = clamp(state.heat + 12, 0, 100);
    if (state.politics) { state.politics.corruption += 15; state.politics.approval -= 6; }
    if (Math.random() < 0.25) log("Схема почти всплыла.", "bad");
    else log("Конверт меняет хозяина.", "crime");
    render();
  }
  function foundBiz(id) {
    var def = CAREERS.businesses.filter(function (b) { return b.id === id; })[0];
    if (!def || state.business || state.money < def.cost) return;
    addMoney(-def.cost);
    state.business = { type: id, cash: def.cost * 0.1, marketing: 34, payroll: 40, rnd: 26, quality: 42, reputation: 35, staff: 2, age: 0, public: false, scandal: false };
    log(def.name + " открывается.", "money");
    render();
  }
  function tryIpo(force) {
    if (!state.business) return;
    var value = businessValue();
    var def = CAREERS.businesses.filter(function (b) { return b.id === state.business.type; })[0];
    if (!force && (state.business.reputation < 55 || value < def.cost * 3)) { toast("Биржа ещё не верит оценке."); return; }
    if (state.business.public) return;
    state.business.public = true;
    addMoney(value * 0.42);
    state.counters.ipos += 1;
    addStat("fame", 8);
    log("Колокол биржи. На счёт падает доля размещения.", "epic");
    SFX.play("fanfare");
  }
  function enroll(id) {
    var ed = eduById(id);
    if (!canStudy(ed)) return toast("Пока не берут.");
    var free = state.stats.intelligence >= 82 || state.flags.got_grant;
    state.education.current = { id: id, left: ed.years, free: free };
    log((free ? "Грант. " : "") + "Старт: " + ed.name + ".", "good");
    render();
  }
  function gym(kind) {
    addMoney(-60);
    if (kind === "cardio") { addStat("health", 3); addSkill("sports", 2); addStat("stress", -4); }
    else { addSkill("sports", 3); addStat("looks", 1); addStat("health", 1); addStat("stress", -2); }
    log("Тренировка закрыта.", "good");
    render();
  }
  function plastic(kind) {
    var cost = kind === "nose" ? 7000 : 9000;
    if (state.money < cost) return toast("Хирург ждёт предоплату.");
    addMoney(-cost);
    if (Math.random() < 0.18) { addStat("looks", -8); addStat("health", -8); log("Операция заживает криво.", "bad"); }
    else { addStat("looks", kind === "nose" ? 8 : 6); addStat("health", -3); log("Зеркало спорит и потом сдаётся.", "good"); }
    render();
  }
  function clinic() {
    var real = state.conditions[0] ? diseaseById(state.conditions[0].id) : null;
    var options = WORLD.diseases.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    if (real && !options.some(function (d) { return d.id === real.id; })) options[0] = real;
    options.push({ id: "healthy", name: "Ничего острого" });
    var sym = real ? real.symptoms.join(", ") : "жалоб почти нет";
    modal('<h3>Кабинет</h3><div class="scene">' + GFX.scene("hospital") + "</div><p>Симптомы: " + esc(sym) + '</p><div class="choices">' + options.map(function (d) {
      return '<button type="button" class="choice" data-dx="' + d.id + '">' + esc(d.name) + "</button>";
    }).join("") + "</div>", function (e) {
      var b = e.target.closest("[data-dx]");
      if (!b) return;
      var guess = b.getAttribute("data-dx");
      addMoney(-250);
      var correct = real ? real.id : "healthy";
      if (guess === correct) {
        if (real) { cure(real.id); addStat("health", 8); }
        else addStat("health", 2);
        log("Диагноз точный.", "good");
      } else {
        addStat("health", -2);
        log("Лечение мимо причины.", "bad");
      }
      closeModal();
    });
  }
  function takeLoan() {
    if (state.loans.length >= 3) return toast("Банк больше не верит.");
    var principal = 8000;
    state.loans.push({ left: principal, rate: 0.12, payment: 1800 });
    addMoney(principal);
    log("Кредит зачислен.", "money");
    render();
  }
  function vacation(id) {
    var v = WORLD.vacations.filter(function (x) { return x.id === id; })[0];
    if (state.money < v.cost) return toast("Путешествие не оплачено.");
    addMoney(-v.cost);
    addStat("happiness", v.happiness);
    addStat("stress", v.stress);
    if (v.health) addStat("health", v.health);
    if (v.sports) addSkill("sports", v.sports);
    if (v.fame) addStat("fame", v.fame);
    if (v.risk && Math.random() < v.risk) inflict("injury");
    log(v.blurb, "good");
    modal('<h3>' + esc(v.name) + '</h3><div class="scene">' + GFX.scene(v.scene) + "</div><p>" + esc(v.blurb) + '</p><button type="button" data-close="1">Вернуться</button>');
    render();
  }
  function nightClub() {
    if (state.age < 18) return toast("Охрана смотрит паспорт.");
    addMoney(-200);
    var roll = Math.random();
    if (roll < 0.15) { addStat("health", -6); state.combat += 1; log("Драка на танцполе.", "bad"); }
    else if (roll < 0.28) { state.heat += 8; log("Рейд. Вас записывают и отпускают.", "crime"); SFX.play("siren"); }
    else if (roll < 0.55 && state.civil === "single") { ensurePartner(); log("Знакомство под музыку.", "love"); }
    else { addStat("happiness", 6); addStat("stress", -5); log("Ночь громкая и в целом добрая.", "good"); }
    render();
  }
  function charity() {
    modal('<h3>Пожертвование</h3><div class="btn-row"><button type="button" data-g="500">500$</button><button type="button" data-g="5000">5 000$</button><button type="button" data-g="50000">50 000$</button></div>', function (e) {
      var b = e.target.closest("[data-g]");
      if (!b) return;
      var n = +b.getAttribute("data-g");
      if (state.money < n) return toast("Суммы нет.");
      addMoney(-n);
      state.counters.charity += n;
      addStat("karma", n > 5000 ? 8 : 3);
      addStat("fame", n > 20000 ? 4 : 1);
      addStat("happiness", 4);
      log("Деньги уходят туда, где их не вернут.", "good");
      closeModal();
    });
  }
  function blackMarket() {
    var rows = WORLD.blackMarket.map(function (item) {
      return '<div class="card"><b>' + esc(item.name) + "</b><p class=\"fine\">" + esc(item.blurb) + "</p><p>" + money(item.price) + '</p><button type="button" data-bm="' + item.id + '">Взять</button></div>';
    }).join("");
    modal('<h3>Чёрный рынок</h3><div class="card-grid">' + rows + "</div>", function (e) {
      var b = e.target.closest("[data-bm]");
      if (!b) return;
      var item = WORLD.blackMarket.filter(function (x) { return x.id === b.getAttribute("data-bm"); })[0];
      if (item.id === "gun" && country().guns === "ban") state.heat += 6;
      if (state.money < item.price) return toast("Нет суммы.");
      addMoney(-item.price);
      state.items[item.id] = (state.items[item.id] || 0) + 1;
      addStat("karma", -2);
      log("Сделка без чека: " + item.name + ".", "crime");
      closeModal();
    });
  }
  function emigrate(id) {
    if (state.prison) return toast("Срок не пускает.");
    if (state.job && (state.job.rank === "pol_president" || state.job.rank === "pol_pm")) return toast("Страна пока на вас.");
    if (id === state.country) return;
    var cost = 2500;
    if (state.money < cost) return toast("Билет не куплен.");
    if ((state.wanted || state.fugitive) && !state.items.passport) {
      if (Math.random() < 0.7) { imprison(2); log("Граница сверяет лицо.", "crime"); render(); return; }
    }
    if (state.items.passport) state.items.passport -= 1;
    addMoney(-cost);
    state.country = id;
    addStat("stress", 6);
    log("Новый адрес: " + country().name + ".", "epic");
    render();
  }
  function appeal() {
    if (state.money < 8000) return toast("Адвокат называет сумму.");
    addMoney(-8000);
    var chance = 0.25 + (state.skills.law || 0) / 200;
    if (Math.random() < chance) { state.prison.years = Math.max(0, state.prison.years - 2); log("Жалоба срезает срок.", "good"); if (state.prison.years <= 0) releasePrison(false); }
    else log("Жалоба возвращается.", "bad");
    render();
  }
  function buyProp(id) {
    var def = propDef(id);
    if (state.money < def.price) return;
    addMoney(-def.price);
    state.seq += 1;
    var home = !state.properties.some(function (p) { return p.home; });
    state.properties.push({ uid: "h" + state.seq, id: id, reno: 0, home: home });
    log("Ключи: " + def.name + ".", "money");
    render();
  }
  function sellProp(uid) {
    var p = state.properties.filter(function (x) { return x.uid === uid; })[0];
    if (!p) return;
    addMoney(assetValue(p) * 0.92);
    state.properties = state.properties.filter(function (x) { return x.uid !== uid; });
    log("Объект продан.", "money");
    render();
  }
  function renovate(uid) {
    var p = state.properties.filter(function (x) { return x.uid === uid; })[0];
    var def = propDef(p.id);
    var cost = def.price * 0.08;
    if (state.money < cost) return toast("Ремонт стоит " + money(cost));
    addMoney(-cost);
    p.reno = clamp((p.reno || 0) + 0.25, 0, 1);
    log("Ремонт поднимает цену.", "money");
    render();
  }
  function buyVeh(id) {
    var def = vehDef(id);
    if (state.money < def.price) return;
    addMoney(-def.price);
    state.seq += 1;
    state.vehicles.push({ uid: "v" + state.seq, id: id });
    addStat("fame", def.prestige / 40);
    log(def.name + " теперь ваш.", "money");
    render();
  }
  function sellVeh(uid) {
    var v = state.vehicles.filter(function (x) { return x.uid === uid; })[0];
    if (!v) return;
    addMoney(vehDef(v.id).price * 0.62);
    state.vehicles = state.vehicles.filter(function (x) { return x.uid !== uid; });
    render();
  }
  function auction() {
    var lot = pick(WORLD.luxury);
    var price = Math.round(lot.price * (0.8 + Math.random() * 0.5));
    modal('<h3>Лот</h3><div class="scene">' + GFX.scene("auction") + "</div><p>" + esc(lot.name) + "</p><p>Молот ждёт " + money(price) + '</p><button type="button" class="primary" id="bid">Забрать</button>', function (e) {
      if (e.target.id !== "bid") return;
      if (state.money < price) return toast("Ставка не обеспечена.");
      addMoney(-price);
      state.luxury.push(lot.id);
      addStat("fame", 2);
      log("Аукцион: " + lot.name + ".", "money");
      closeModal();
    });
  }
  function trade(mode, id) {
    var price = quote(id);
    var pos = state.portfolio.filter(function (p) { return p.id === id; })[0];
    if (!pos) pos = { id: id, qty: 0, avg: price, lev: state.leverage };
    if (mode === "buy") {
      if (state.money < price) return toast("Не хватает на лот.");
      var qty = pos.qty;
      pos.avg = qty > 0 ? (pos.avg * qty + price) / (qty + 1) : price;
      pos.qty += 1;
      pos.lev = state.leverage;
      addMoney(-price);
    } else if (mode === "sell" && pos.qty > 0) {
      addMoney(price);
      pos.qty -= 1;
    } else if (mode === "short") {
      if (state.money < price * 0.3) return toast("Для шорта нужна маржа.");
      pos.avg = pos.qty < 0 ? pos.avg : price;
      pos.qty -= 1;
      pos.lev = state.leverage;
      addMoney(price);
    } else if (mode === "cover" && pos.qty < 0) {
      if (state.money < price) return toast("Закрыть шорт нечем.");
      addMoney(-price);
      pos.qty += 1;
    }
    if (pos.qty !== 0 && state.portfolio.indexOf(pos) < 0) state.portfolio.push(pos);
    state.portfolio = state.portfolio.filter(function (p) { return p.qty !== 0; });
    render();
  }

  function cardValue(c) { if (c >= 11) return 10; if (c === 1) return 11; return c; }
  function handTotal(cards) {
    var sum = cards.reduce(function (s, c) { return s + cardValue(c); }, 0);
    var aces = cards.filter(function (c) { return c === 1; }).length;
    while (sum > 21 && aces) { sum -= 10; aces -= 1; }
    return sum;
  }
  function blackjack() {
    if (state.money < 100) return toast("Минимальная ставка 100$.");
    var bet = Math.min(500, Math.floor(state.money / 5));
    var deck = [];
    for (var n = 1; n <= 13; n++) for (var s = 0; s < 4; s++) deck.push(n);
    deck.sort(function () { return Math.random() - 0.5; });
    var player = [deck.pop(), deck.pop()];
    var dealer = [deck.pop(), deck.pop()];
    function paint(done) {
      modal('<h3>Блэкджек</h3><p>Ставка ' + money(bet) + "</p><p>Дилер: " + (done ? dealer.join(" · ") + " = " + handTotal(dealer) : dealer[0] + " · ?") + "</p><p>Вы: " + player.join(" · ") + " = " + handTotal(player) + '</p><div class="btn-row">' + (done ? "" : '<button type="button" id="hit">Ещё</button><button type="button" id="stand">Хватит</button>') + "</div>");
      if (!done) {
        $("hit").onclick = function () {
          player.push(deck.pop());
          if (handTotal(player) > 21) settle(false);
          else paint(false);
        };
        $("stand").onclick = function () {
          while (handTotal(dealer) < 17) dealer.push(deck.pop());
          var ps = handTotal(player), ds = handTotal(dealer);
          settle(ds > 21 || ps > ds);
        };
      }
    }
    function settle(win) {
      if (win) { addMoney(bet); addStat("happiness", 3); }
      else { addMoney(-bet); addStat("happiness", -2); }
      if (hasTrait("gambler")) addStat("stress", -2);
      modal("<h3>" + (win ? "Ваша раздача" : "Дилер ближе") + '</h3><button type="button" data-close="1">Закрыть</button>');
      render();
    }
    paint(false);
  }
  function roulette() {
    if (state.money < 100) return toast("Казино ждёт фишку.");
    modal('<h3>Рулетка</h3><div class="btn-row"><button type="button" data-bet="red">Красное</button><button type="button" data-bet="black">Чёрное</button><button type="button" data-bet="num">Номер 17</button></div>', function (e) {
      var b = e.target.closest("[data-bet]");
      if (!b) return;
      var kind = b.getAttribute("data-bet");
      var bet = 200;
      if (state.money < bet) return;
      var n = irand(0, 36);
      var red = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].indexOf(n) >= 0;
      var win = kind === "num" ? n === 17 : (kind === "red" ? red : n !== 0 && !red);
      var luck = hasTrait("lucky") ? 0.04 : 0;
      if (!win && Math.random() < luck) win = true;
      if (win) addMoney(kind === "num" ? bet * 35 : bet);
      else addMoney(-bet);
      log("Рулетка: " + n + (win ? ". Выигрыш." : ". Мимо."), win ? "money" : "bad");
      closeModal();
    });
  }
  function slots() {
    if (state.money < 50) return;
    var icons = ["7", "BAR", "★"];
    var a = pick(icons), b = pick(icons), c = pick(icons);
    addMoney(-50);
    if (a === b && b === c) addMoney(a === "7" ? 800 : 250);
    else if (a === b || b === c || a === c) addMoney(80);
    modal("<h3>" + a + " " + b + " " + c + '</h3><button type="button" data-close="1">Отойти</button>');
    render();
  }
  function lottery() {
    addMoney(-30);
    var odds = hasTrait("lucky") ? 40 : hasTrait("unlucky") ? 90 : 60;
    if (irand(1, odds) === 1) { addMoney(8000); log("Лотерея улыбается.", "money"); SFX.play("fanfare"); }
    else log("Билет молчит.", "info");
    render();
  }

  function openWill() {
    modal('<h3>Завещание</h3><p class="fine">Доли в процентах. Наследник получит детскую часть капитала.</p><label>Супругу <input id="w1" type="number" min="0" max="100" value="' + state.will.spouse + '"></label><label>Детям <input id="w2" type="number" min="0" max="100" value="' + state.will.children + '"></label><label>Благотворительности <input id="w3" type="number" min="0" max="100" value="' + state.will.charity + '"></label><button type="button" class="primary" id="save-will">Записать</button>', function (e) {
      if (e.target.id !== "save-will") return;
      var a = +$("w1").value || 0, b = +$("w2").value || 0, c = +$("w3").value || 0;
      var sum = a + b + c || 1;
      state.will = { spouse: Math.round(a / sum * 100), children: Math.round(b / sum * 100), charity: Math.round(c / sum * 100) };
      state.flags.will_done = true;
      log("Завещание обновлено.", "info");
      closeModal();
    });
  }
  function modal(html, handler) {
    state.busy = true;
    $("modal-root").innerHTML = '<div class="modal-back"><div class="modal">' + html + '<div class="btn-row"><button type="button" data-close="1" id="close-m">Закрыть</button></div></div></div>';
    $("modal-root").onclick = function (e) {
      if (e.target.getAttribute("data-close") || e.target.id === "close-m") { closeModal(); return; }
      if (e.target.classList.contains("modal-back") && !state.eventLock) { closeModal(); return; }
      if (handler) handler(e);
    };
    render();
  }
  function closeModal() {
    $("modal-root").innerHTML = "";
    state.busy = false;
    state.eventLock = false;
    render();
  }

  function save() {
    if (!state) return;
    localStorage.setItem(SAVE, JSON.stringify(state));
  }
  function loadSave() {
    var raw = localStorage.getItem(SAVE);
    if (!raw) return false;
    state = JSON.parse(raw);
    if (state.dead) { var why = state.dead.reason; state.dead = null; render(); die(why); return true; }
    render();
    return true;
  }
  function loadHall() {
    try { return JSON.parse(localStorage.getItem(HALL) || "[]"); } catch (e) { return []; }
  }
  function exportJson() {
    if (!state) return toast("Некого экспортировать.");
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "life-" + state.name + ".json";
    a.click();
  }
  function importJson(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        state = JSON.parse(reader.result);
        save();
        render();
        toast("Жизнь загружена.");
      } catch (e) { toast("Файл не читается."); }
    };
    reader.readAsText(file);
  }

  function showMenu() {
    state = null;
    $("screen-game").classList.add("hidden");
    $("screen-create").classList.add("hidden");
    $("screen-menu").classList.remove("hidden");
    $("modal-root").innerHTML = "";
  }
  function openCreate() {
    $("screen-menu").classList.add("hidden");
    $("screen-create").classList.remove("hidden");
    var select = $("c-country");
    select.innerHTML = WORLD.countries.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + " · налог " + Math.round(c.tax * 100) + "% · " + c.gov + "</option>";
    }).join("");
    create.seed = irand(1, 999999);
    var idn = randomIdentity("ru", create.gender);
    $("c-name").value = idn.name;
    $("c-surname").value = idn.surname;
    preview();
  }
  function preview() {
    var look = GFX.randomLook(create.seed, create.gender, 25);
    $("preview-avatar").innerHTML = GFX.avatar({ age: 25, gender: create.gender, look: look, happiness: 70, stress: 15, outfit: "casual" });
  }
  function startLife(ev) {
    ev.preventDefault();
    state = blank();
    state.gender = create.gender;
    state.country = $("c-country").value;
    state.name = ($("c-name").value || "Алекс").trim().slice(0, 24);
    state.surname = ($("c-surname").value || "Безфамильный").trim().slice(0, 24);
    state.look = GFX.randomLook(create.seed, state.gender, 0);
    var bag = WORLD.traits.slice();
    state.traits = [];
    for (var i = 0; i < 2; i++) {
      var t = pick(bag);
      bag = bag.filter(function (x) { return x !== t; });
      state.traits.push(t.id);
    }
    if (hasTrait("prodigy")) state.stats.intelligence += 12;
    if (hasTrait("athlete")) { state.stats.health += 8; state.skills.sports += 8; }
    if (hasTrait("charismatic")) state.skills.charisma += 8;
    if (hasTrait("beautiful")) state.stats.looks += 18;
    if (hasTrait("fragile")) state.stats.health -= 10;
    if (hasTrait("empath")) state.stats.karma += 8;
    if (hasTrait("ruthless")) state.stats.karma -= 8;
    if (hasTrait("iron_immune")) state.stats.health += 5;
    if (hasTrait("silver_tongue")) state.skills.law += 6;
    if (hasTrait("creative_spark")) state.skills.creative += 6;
    state.stats.intelligence = clamp(state.stats.intelligence + irand(-6, 8), 15, 95);
    state.stats.looks = clamp(state.stats.looks + irand(-4, 6), 10, 98);
    var mother = makePerson({ role: "parent", gender: "f", age: irand(24, 36), relation: irand(70, 95), job: "семья" });
    var father = makePerson({ role: "parent", gender: "m", age: irand(26, 42), relation: irand(60, 92), job: "семья" });
    if (Math.random() < 0.45) makePerson({ role: "sibling", age: irand(2, 8), relation: irand(40, 80), surname: state.surname });
    state.money = irand(300, 2200) + (hasTrait("lucky") ? 800 : 0);
    state.npc.bully = randomIdentity(state.country, "m").name;
    state.npc.crush = randomIdentity(state.country, state.gender === "f" ? "m" : "f").name;
    state.npc.rival = randomIdentity(state.country, "m").name;
    WORLD.market.forEach(function (a) { state.market.history[a.id] = [a.price]; });
    log("Рождение в " + country().city + ". Рядом " + mother.name + " и " + father.name + ".", "epic");
    state.queue.push("birth");
    save();
    render();
    showNext();
  }

  function boot() {
    CAREERS.branches.forEach(function (b) {
      b.ranks.forEach(function (r) { r.branch = b.id; });
    });
    var ranks = 0;
    CAREERS.branches.forEach(function (b) { ranks += b.ranks.length; });
    $("meta-counts").textContent = ranks + " ступеней · " + WORLD.events.length + " событий · " + WORLD.countries.length + " стран · " + WORLD.properties.length + " объектов";
    $("menu-art").innerHTML = GFX.skyline();
    var settings = {};
    try { settings = JSON.parse(localStorage.getItem(SETTINGS) || "{}"); } catch (e) { settings = {}; }
    if (settings.theme) document.documentElement.setAttribute("data-theme", settings.theme);
    if (settings.sound === false) SFX.setEnabled(false);
    syncToggles();
    $("btn-new").onclick = function () { SFX.unlock(); openCreate(); };
    $("btn-continue").onclick = function () { SFX.unlock(); if (!loadSave()) toast("Сохранения нет."); };
    $("btn-import").onclick = function () { $("import-file").click(); };
    $("import-file").onchange = function (e) { if (e.target.files[0]) importJson(e.target.files[0]); };
    $("btn-hall").onclick = function () {
      var hall = loadHall();
      var html = hall.length ? hall.map(function (h) { return "<p><b>" + esc(h.title) + "</b> — " + esc(h.name) + ", " + h.years + " лет, " + esc(h.country) + "</p>"; }).join("") : "<p>Пока пусто. Смерть записывает сюда итог.</p>";
      $("screen-menu").insertAdjacentHTML("beforeend", '<div class="modal-back" id="hall-pop"><div class="modal"><h3>Зал славы</h3>' + html + '<button type="button" id="hall-x">Закрыть</button></div></div>');
      $("hall-x").onclick = function () { $("hall-pop").remove(); };
    };
    $("btn-theme").onclick = function () {
      var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      settings.theme = next;
      localStorage.setItem(SETTINGS, JSON.stringify(settings));
      syncToggles();
    };
    $("btn-sound").onclick = function () {
      SFX.setEnabled(!SFX.isEnabled());
      settings.sound = SFX.isEnabled();
      localStorage.setItem(SETTINGS, JSON.stringify(settings));
      if (SFX.isEnabled()) SFX.play("ui");
      syncToggles();
    };
    $("btn-reroll").onclick = function () { create.seed = irand(1, 999999); preview(); };
    $("btn-random-name").onclick = function () {
      var idn = randomIdentity($("c-country").value || "ru", create.gender);
      $("c-name").value = idn.name;
      $("c-surname").value = idn.surname;
    };
    $("btn-back-menu").onclick = showMenu;
    document.querySelectorAll("#create-form .seg button").forEach(function (b) {
      b.onclick = function () {
        create.gender = b.getAttribute("data-gender");
        document.querySelectorAll("#create-form .seg button").forEach(function (x) { x.classList.toggle("active", x === b); });
        preview();
      };
    });
    $("create-form").onsubmit = startLife;
    $("btn-year").onclick = function () { tick(12); };
    $("btn-half").onclick = function () { tick(6); };
    $("btn-save").onclick = function () { save(); toast("Сохранено в браузере."); };
    $("btn-export").onclick = exportJson;
    $("btn-to-menu").onclick = function () { save(); showMenu(); };
    document.body.addEventListener("pointerdown", function () { SFX.unlock(); });
    document.body.addEventListener("click", function (e) {
      if (e.target.closest("#modal-root")) return;
      var tab = e.target.closest("#tabs button");
      if (tab) { act("tab", tab.getAttribute("data-tab")); return; }
      var node = e.target.closest("[data-act]");
      if (!node || !state) return;
      if (node.tagName === "INPUT") return;
      act(node.getAttribute("data-act"), node.getAttribute("data-arg"));
    });
    document.body.addEventListener("change", function (e) {
      var node = e.target.closest("[data-act='biz']");
      if (!node || !state || !state.business) return;
      state.business[node.getAttribute("data-arg")] = +node.value;
    });
  }
  function syncToggles() {
    var light = document.documentElement.getAttribute("data-theme") === "light";
    $("btn-theme").textContent = light ? "Тёмная тема" : "Светлая тема";
    $("btn-sound").textContent = SFX.isEnabled() ? "Звук: вкл" : "Звук: выкл";
  }

  document.addEventListener("DOMContentLoaded", boot);
  return { boot: boot };
})();
