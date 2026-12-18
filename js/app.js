var SUPABASE_URL = "https://gilmatfafoijjpxvwvdi.supabase.co";
var SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpbG1hdGZhZm9pampweHZ3dmRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MjA5MzksImV4cCI6MjExMjk5NjkzOX0.-_pfSRXRvzy1HUwi-DRDTtfl4qoYv5f5wjlzgRnT4Q0";
var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
var ADS = [], SHOWN = [], PRICES = null, MINE = null, adsState = "loading", offlineAt = null;

function $(id) { return document.getElementById(id); }
function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
function num(n) { return Number(n).toLocaleString(numLocale()); }
function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
var ICONS = [["oignon","🧅"],["tomate","🍅"],["pomme de terre","🥔"],["patate","🍠"],["carotte","🥕"],["piment","🌶️"],["aubergine","🍆"],["mais","🌽"],["maïs","🌽"],["arachide","🥜"],["mangue","🥭"],["banane","🍌"],["citron","🍋"],["pasteque","🍉"],["melon","🍈"],["chou","🥬"],["salade","🥬"],["concombre","🥒"],["ail","🧄"],["mil","🌾"],["sorgho","🌾"],["riz","🌾"],["niebe","🫘"],["haricot","🫘"],["gombo","🌿"],["bissap","🌺"],["manioc","🥔"]];
function iconFor(p) { var n = norm(p); for (var i = 0; i < ICONS.length; i++) if (n.indexOf(norm(ICONS[i][0])) !== -1) return ICONS[i][1]; return "🌱"; }
var SVG = {
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.200-7-11.500A7 7 0 0 1 19 9.500C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.800 7L4 20l1.100-4A8 8 0 1 1 20 12z"/></svg>',
  box: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  share: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  trash: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};
function skeleton(n) { var h = ""; for (var i = 0; i < n; i++) h += '<div class="ad sk" aria-hidden="true"></div>'; return h; }
// Affiche un message d'état ; kind = "ok" | "err" | ""
function say(id, text, kind) { var el = $(id); if (!el) return; el.textContent = text; el.setAttribute("data-k", kind || ""); }
function dbMsg(err, fallback) { return err && err.code === "P0001" && err.message ? err.message : fallback; }

// ---------- Copie locale (connexion faible), message WhatsApp, partage, installation ----------
var CACHE_KEY = "suuf_cache_v1";
function cacheLoad() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { return null; } }
function cacheSave(o) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch (e) {} }
var CACHE = cacheLoad() || {};
function showOffline() {
  var n = $("offlineNote"); if (!n) return;
  if (offlineAt) { n.textContent = t("js.offline", { d: new Date(offlineAt).toLocaleDateString(numLocale()) }); n.classList.remove("hidden"); }
  else n.classList.add("hidden");
}
function waText(a) { return t("js.waMsg", { p: a.produit, z: a.zone }); }
function siteUrl() { return location.href.split("#")[0].split("?")[0].replace(/(publier|legal)\.html$/, "") + "?lang=" + LANG + "#annonces"; }
function shareAd(a) {
  if (!a) return;
  var text = t("js.shareText", { p: a.produit, price: num(a.prix), z: a.zone }), url = siteUrl();
  if (navigator.share) { navigator.share({ title: "Suuf", text: text, url: url }).catch(function () {}); return; }
  window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
}
var deferredInstall = null;
function initInstall() {
  var b = $("installBtn"); if (!b) return;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredInstall = e; show("installBtn", true); });
  window.addEventListener("appinstalled", function () { show("installBtn", false); });
  b.onclick = function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    var done = function () { deferredInstall = null; show("installBtn", false); };
    deferredInstall.userChoice.then(done, done);
  };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (ios && !standalone && $("iosHint")) show("iosHint", true);
}
function registerSW() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}

// ---------- Accueil : annonces ----------
async function loadAds() {
  var res = await db.from("annonces")
    .select("produit,quantite_kg,prix_kg,zone,telephone,created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (res.error) { console.error(res.error); return null; }
  return res.data.map(function (r) {
    return { produit: r.produit, qte: r.quantite_kg, prix: r.prix_kg, zone: r.zone, tel: r.telephone, date: r.created_at };
  });
}
function fillSelect(id, key) {
  var el = $(id), cur = el.value, seen = {};
  while (el.options.length > 1) el.remove(1);
  ADS.forEach(function (a) {
    var k = norm(a[key]);
    if (!seen[k]) { seen[k] = 1; var o = document.createElement("option"); o.value = k; o.textContent = a[key]; el.appendChild(o); }
  });
  el.value = cur;
}
function daysSince(iso) { return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); }
function ageLabel(iso) {
  var d = daysSince(iso);
  if (d <= 0) return t("js.today");
  if (d === 1) return t("js.yesterday");
  return tn("js.daysAgo", d, { n: d });
}
function renderAds() {
  syncChips();
  var p = $("fProduit").value, z = $("fZone").value;
  var rows = ADS.filter(function (a) { return (!p || norm(a.produit) === p) && (!z || norm(a.zone) === z); });
  var box = $("list"), c = $("count");
  if (c) c.textContent = tn("js.count", rows.length, { n: rows.length });
  if (!rows.length) { box.innerHTML = '<div class="empty">' + t("js.adsEmpty") + '</div>'; return; }
  SHOWN = rows;
  box.innerHTML = rows.map(function (a, i) {
    var tel = String(a.tel).replace(/\D/g, "");
    return '<article class="ad"><div class="ad-top"><span class="ico" aria-hidden="true">' + iconFor(a.produit) + '</span><div><h3>' + esc(a.produit) + '</h3><span class="zone">' + SVG.pin + esc(a.zone) + '</span></div><button type="button" class="share" data-share="' + i + '" aria-label="' + esc(t("js.share")) + '">' + SVG.share + '</button></div>' +
      '<div class="pricebox"><span class="price">' + num(a.prix) + ' <small>' + t("js.unit") + '</small></span></div>' +
      '<ul class="chips"><li>' + SVG.box + t("js.avail", { n: num(a.qte) }) + '</li><li' + (daysSince(a.date) <= 0 ? ' class="new"' : '') + '>' + SVG.clock + ageLabel(a.date) + '</li></ul>' +
      '<div class="acts"><a class="btn" href="tel:+' + tel + '">' + SVG.phone + t("js.call") + '</a><a class="btn alt wa" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(waText(a)) + '" rel="noopener">' + SVG.chat + 'WhatsApp</a></div></article>';
  }).join("");
}

// ---------- Accueil : prix du jour (médiane des 48 dernières heures) ----------
function renderPrices() {
  var body = $("prices"); if (!body || PRICES === null) return;
  if (PRICES === "error") { body.innerHTML = '<tr><td colspan="4">' + t("js.pricesNone") + '</td></tr>'; return; }
  if (!PRICES.length) { body.innerHTML = '<tr><td colspan="4">' + t("js.pricesEmpty") + '</td></tr>'; return; }
  body.innerHTML = PRICES.map(function (r) {
    return '<tr><td data-label="' + esc(t("f.product")) + '"><span class="pi">' + iconFor(r.produit) + '</span>' + esc(r.produit) + '</td><td data-label="' + esc(t("f.market")) + '">' + esc(r.marche) + '</td><td data-label="' + esc(t("th.pricekg")) + '"><strong>' + num(r.prix_kg) + ' FCFA</strong></td><td data-label="' + esc(t("th.updated")) + '">' +
      ageLabel(r.maj) + " · " + tn("js.report", r.nb_signalements, { n: r.nb_signalements }) + "</td></tr>";
  }).join("");
}
async function loadPrices() {
  var res = await db.from("prix_du_jour").select("*").order("produit", { ascending: true }).limit(200);
  if (res.error) console.error(res.error);
  if (!res.error) { CACHE.prices = res.data; CACHE.pricesAt = Date.now(); cacheSave(CACHE); }
  else if (CACHE.prices) { offlineAt = offlineAt || CACHE.pricesAt || CACHE.at || Date.now(); showOffline(); }
  PRICES = res.error ? (CACHE.prices || "error") : res.data;
  renderPrices();
}

async function initHome() {
  $("list").innerHTML = skeleton(3);
  $("list").onclick = function (e) { var b = e.target.closest("[data-share]"); if (b) shareAd(SHOWN[Number(b.getAttribute("data-share"))]); };
  loadPrices();
  var data = await loadAds();
  if (data === null) {
    if (CACHE.ads && CACHE.ads.length) { data = CACHE.ads; offlineAt = CACHE.at || Date.now(); }   // hors connexion : dernière copie
    else { adsState = "error"; $("list").innerHTML = '<div class="empty">' + t("js.adsLoadError") + '</div>'; return; }
  } else { CACHE.ads = data; CACHE.at = Date.now(); cacheSave(CACHE); offlineAt = null; }
  ADS = data; adsState = "ok"; showOffline();
  if ($("stat")) $("stat").textContent = ADS.length;
  fillSelect("fProduit", "produit"); fillSelect("fZone", "zone"); buildChips();
  $("fProduit").onchange = renderAds; $("fZone").onchange = renderAds;
  renderAds();
}

// ---------- Espace producteur : connexion + publication ----------
var mode = "login", pwdShown = false, currentUid = null;
// Connexion par numéro OU e-mail + mot de passe. Un numéro devient « 221771234567@<domaine> ».
// Aucun e-mail n'est envoyé. Remplacez le domaine par le vôtre si Supabase le refuse (voir README).
var LOGIN_DOMAIN = SUPABASE_URL.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
function phoneToEmail(d) { return d + "@" + LOGIN_DOMAIN; }
function fmtPhone(d) { return d.length === 12 && d.indexOf("221") === 0 ? "+221 " + d.slice(3, 5) + " " + d.slice(5, 8) + " " + d.slice(8, 10) + " " + d.slice(10) : "+" + d; }
function accountInfo(u) {
  var em = u.email || "", m = u.user_metadata || {};
  if (m.phone || em.slice(-(LOGIN_DOMAIN.length + 1)) === "@" + LOGIN_DOMAIN) {
    var d = String(m.phone || em.split("@")[0]).replace(/\D/g, "");
    return { label: fmtPhone(d), phone: d };
  }
  return { label: em || (u.phone ? "+" + u.phone.replace(/\D/g, "") : t("js.connected")), phone: String(u.phone || "").replace(/\D/g, "") };
}
function normalizePhone(v) {
  var d = String(v).replace(/\D/g, "");
  if (d.length === 9 && d.charAt(0) === "7") d = "221" + d; // numéro sénégalais sans indicatif
  return d.length >= 9 && d.length <= 15 ? "+" + d : "";
}
function show(id, on) { $(id).classList.toggle("hidden", !on); }

function startCooldown(btn, seconds, label) {
  clearInterval(btn._t);
  var left = seconds; btn.disabled = true;
  function tick() {
    if (left <= 0) { clearInterval(btn._t); btn._t = null; btn.disabled = false; refreshAuthTexts(); return; }
    btn.textContent = label + " (" + left + " s)"; left--;
  }
  tick(); btn._t = setInterval(tick, 1000);
}
function refreshAuthTexts() {
  var b = $("authBtn"); if (!b) return;
  if (!b._t) b.textContent = t(mode === "login" ? "js.login" : "js.signup");
  $("togglePwd").textContent = t(pwdShown ? "js.hide" : "js.show");
}

function setLoggedIn(session) {
  var uid = session ? session.user.id : null;
  if (uid === currentUid && (!!session) === !$("app").classList.contains("hidden")) return; // ex. renouvellement du jeton
  currentUid = uid;
  show("authBox", !session); show("app", !!session);
  if (session) {
    var info = accountInfo(session.user);
    $("who").textContent = info.label;
    if (!$("tel").value && info.phone) $("tel").value = info.phone;
    loadMine(uid);
    show("adminLink", false);
    db.rpc("is_admin").then(function (r) { if (!r.error && r.data === true && currentUid === uid) show("adminLink", true); });
  } else {
    show("adminLink", false); MINE = null; $("mine").innerHTML = "";
  }
}

async function loadMine(uid) {
  var res = await db.from("annonces").select("*").eq("user_id", uid).order("created_at", { ascending: false });
  if (res.error) console.error(res.error);
  MINE = res.error ? "error" : res.data;
  renderMine();
}
function renderMine() {
  var box = $("mine"); if (!box || MINE === null) return;
  if (MINE === "error") { box.innerHTML = '<div class="empty">' + t("js.mineLoadError") + '</div>'; return; }
  if (!MINE.length) { box.innerHTML = '<div class="empty">' + t("js.mineEmpty") + '</div>'; return; }
  box.innerHTML = MINE.map(function (a) {
    var exp = a.expire_le ? new Date(a.expire_le) : null;
    var expired = exp && exp.getTime() < Date.now();
    return '<article class="ad"><div class="ad-top"><span class="ico" aria-hidden="true">' + iconFor(a.produit) + '</span><div><h3>' + esc(a.produit) + '</h3><span class="zone">' + SVG.pin + esc(a.zone) + '</span></div></div>' +
      '<div class="pricebox"><span class="price">' + num(a.prix_kg) + ' <small>' + t("js.unit") + '</small></span></div>' +
      '<ul class="chips"><li>' + SVG.box + num(a.quantite_kg) + ' kg</li>' + (a.masquee ? '<li class="warn">' + t("js.hiddenByTeam") + '</li>' : '') + (exp ? (expired ? '<li class="warn">' + t("js.expired") + '</li>' : '<li>' + SVG.clock + t("js.expiresOn", { d: exp.toLocaleDateString(numLocale()) }) + '</li>') : '') + '</ul>' +
      '<div class="acts"><button class="btn alt sm" data-del="' + Number(a.id) + '">' + t("js.delete") + '</button></div></article>';
  }).join("");
  box.querySelectorAll("[data-del]").forEach(function (b) {
    var armed = false, tm;
    b.onclick = async function () {
      if (!armed) {
        armed = true; b.textContent = t("js.deleteConfirm");
        tm = setTimeout(function () { armed = false; b.textContent = t("js.delete"); }, 4000);
        return;
      }
      clearTimeout(tm); b.disabled = true;
      var r = await db.from("annonces").delete().eq("id", b.getAttribute("data-del"));
      if (r.error) { console.error(r.error); b.disabled = false; armed = false; b.textContent = t("js.delete"); say("msg", t("js.deleteFail"), "err"); return; }
      loadMine(currentUid);
    };
  });
}

function initPublish() {
  db.auth.onAuthStateChange(function (_e, session) { setTimeout(function () { setLoggedIn(session); }, 0); });

  function setMode(m) {
    mode = m;
    $("tabLogin").setAttribute("aria-selected", String(m === "login"));
    $("tabSignup").setAttribute("aria-selected", String(m === "signup"));
    show("pwd2Wrap", m === "signup"); show("forgot", m === "login"); show("consent", m === "signup");
    $("pwd").setAttribute("autocomplete", m === "login" ? "current-password" : "new-password");
    say("authMsg", "", ""); refreshAuthTexts();
  }
  $("tabLogin").onclick = function () { setMode("login"); };
  $("tabSignup").onclick = function () { setMode("signup"); };
  $("togglePwd").onclick = function () {
    pwdShown = !pwdShown;
    $("pwd").type = pwdShown ? "text" : "password"; $("pwd2").type = pwdShown ? "text" : "password";
    refreshAuthTexts();
  };

  // Un numéro devient un identifiant technique ; un e-mail est utilisé tel quel.
  function readIdentity() {
    var raw = $("identifier").value.trim();
    if (raw.indexOf("@") !== -1) {
      var em = raw.toLowerCase();
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? { email: em, meta: {} } : null;
    }
    var d = normalizePhone(raw).replace(/\D/g, "");
    return d ? { email: phoneToEmail(d), meta: { phone: d } } : null;
  }

  $("authForm").onsubmit = async function (e) {
    e.preventDefault();
    var btn = $("authBtn"); if (btn.disabled) return;
    var id = readIdentity(), pwd = $("pwd").value;
    if (!id) { say("authMsg", t("js.badId"), "err"); return; }
    if (pwd.length < 6) { say("authMsg", t("js.pwdShort"), "err"); return; }
    if (mode === "signup" && pwd !== $("pwd2").value) { say("authMsg", t("js.pwdMismatch"), "err"); return; }
    var label = btn.textContent; btn.disabled = true;
    say("authMsg", t(mode === "login" ? "js.signingIn" : "js.creating"), "");
    var r = mode === "login"
      ? await db.auth.signInWithPassword({ email: id.email, password: pwd })
      : await db.auth.signUp({ email: id.email, password: pwd, options: { data: id.meta } });
    if (r.error) {
      console.error(r.error);
      var tx = String(r.error.message || "");
      if (r.error.status === 429) say("authMsg", t("js.rate"), "err");
      else if (r.error.code === "weak_password") say("authMsg", t("js.weak"), "err");
      else if (mode === "signup" && /already|registered|exists/i.test(tx)) { setMode("login"); say("authMsg", t("js.exists"), "err"); }
      else if (mode === "login") say("authMsg", t("js.badLogin"), "err");
      else say("authMsg", t("js.createFail"), "err");
      startCooldown(btn, 3, label); return;
    }
    btn.disabled = false;
    if (mode === "signup" && !r.data.session) { say("authMsg", t("js.confirmOn"), "err"); return; }
    say("authMsg", "", ""); $("pwd").value = ""; $("pwd2").value = "";
  };
  $("logout").onclick = function () { db.auth.signOut(); };

  $("form").onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(e.target), tel = normalizePhone(f.get("tel")).replace(/\D/g, "");
    if (!tel) { say("msg", t("js.telBad"), "err"); return; }
    var btn = e.target.querySelector("button"); btn.disabled = true; say("msg", t("js.publishing"), "");
    var r = await db.from("annonces").insert({
      produit: String(f.get("produit")).trim(), quantite_kg: Math.round(Number(f.get("qte"))),
      prix_kg: Math.round(Number(f.get("prix"))), zone: String(f.get("zone")).trim(), telephone: tel
    });
    btn.disabled = false;
    if (r.error) { console.error(r.error); say("msg", dbMsg(r.error, t("js.publishFail")), "err"); return; }
    var keep = $("tel").value; e.target.reset(); $("tel").value = keep;
    say("msg", t("js.published"), "ok"); loadMine(currentUid);
  };

  $("priceForm").onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(e.target), btn = e.target.querySelector("button"); btn.disabled = true;
    var r = await db.from("prix_marche").insert({
      produit: String(f.get("produit")).trim(), marche: String(f.get("marche")).trim(), prix_kg: Math.round(Number(f.get("prix")))
    });
    btn.disabled = false;
    if (r.error) { console.error(r.error); say("priceMsg", dbMsg(r.error, t("js.priceFail")), "err"); return; }
    e.target.reset(); say("priceMsg", t("js.priceThanks"), "ok");
  };
}

// ---------- Puces de filtre par produit ----------
var CHIP_KEYS = [];
function buildChips() {
  var box = $("chipbar"); if (!box || !ADS.length) return;
  var seen = {}, list = [];
  ADS.forEach(function (a) {
    var k = norm(a.produit);
    if (!seen[k]) { seen[k] = { k: k, label: a.produit, n: 0 }; list.push(seen[k]); }
    seen[k].n++;
  });
  list.sort(function (a, b) { return b.n - a.n; });
  list = list.slice(0, 8);
  CHIP_KEYS = [""].concat(list.map(function (x) { return x.k; }));
  box.innerHTML = '<button type="button" class="chip" data-i="0" aria-pressed="true">' + t("js.chipAll") + ' <span class="n">' + ADS.length + '</span></button>' +
    list.map(function (x, i) {
      return '<button type="button" class="chip" data-i="' + (i + 1) + '" aria-pressed="false"><span aria-hidden="true">' + iconFor(x.label) + '</span>' + esc(x.label) + ' <span class="n">' + x.n + '</span></button>';
    }).join("");
  box.querySelectorAll(".chip").forEach(function (b) {
    b.onclick = function () { $("fProduit").value = CHIP_KEYS[Number(b.getAttribute("data-i"))]; renderAds(); };
  });
}
function syncChips() {
  var sel = $("fProduit"); if (!sel) return;
  document.querySelectorAll("#chipbar .chip").forEach(function (b) {
    b.setAttribute("aria-pressed", String(CHIP_KEYS[Number(b.getAttribute("data-i"))] === sel.value));
  });
}

// ---------- Accès discret à l'administration : 5 appuis rapides sur le logo ----------
// Ouvre seulement la page de connexion admin ; les droits restent vérifiés par la base de données.
// Le compte des appuis survit au changement de page (sur l'accueil, le logo ne recharge pas la page).
function initSecretTap() {
  var logo = document.querySelector("header.top .logo");
  if (!logo || document.body.getAttribute("data-page") === "admin") return;
  var KEY = "suuf_tap", TAPS = 5, GAP = 2000, mem = { n: 0, t: 0 };
  function read() { try { var v = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (v) return v; } catch (e) {} return mem; }
  function write(o) { mem = o; try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  logo.addEventListener("click", function (e) {
    var now = Date.now(), s = read();
    s.n = (now - s.t > GAP ? 0 : s.n) + 1; s.t = now;
    if (s.n >= TAPS) {
      write({ n: 0, t: 0 }); e.preventDefault();
      if (navigator.vibrate) navigator.vibrate(40);
      location.href = "admin.html"; return;
    }
    write(s);
    if ($("list")) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
}

// ---------- Menu mobile + apparition au défilement ----------
function initNav() {
  var b = $("burger"), m = $("menu"); if (!b || !m) return;
  function close() { m.classList.remove("open"); b.setAttribute("aria-expanded", "false"); }
  b.onclick = function () { var o = m.classList.toggle("open"); b.setAttribute("aria-expanded", String(o)); };
  m.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", close); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
}
function initReveal() {
  if (!("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll(".steps li, .sec-head, .filters, .scroll, .faq details, .cta").forEach(function (el) { el.classList.add("rv"); io.observe(el); });
}

// ---------- Changement de langue : on redessine les contenus dynamiques ----------
window.addEventListener("langchange", function () {
  document.querySelectorAll(".note[role=status]").forEach(function (el) { el.textContent = ""; el.setAttribute("data-k", ""); });
  if ($("list")) {
    if (adsState === "error") $("list").innerHTML = '<div class="empty">' + t("js.adsLoadError") + '</div>';
    else if (adsState === "ok") { buildChips(); renderAds(); }
    renderPrices(); showOffline();
  }
  if ($("authForm")) { refreshAuthTexts(); renderMine(); }
});

initNav();
initSecretTap();
initInstall();
registerSW();
initReveal();
if ($("list")) initHome();
if ($("form")) initPublish();
