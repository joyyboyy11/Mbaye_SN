var SUPABASE_URL = "https://gilmatfafoijjpxvwvdi.supabase.co";
var SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpbG1hdGZhZm9pampweHZ3dmRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MjA5MzksImV4cCI6MjExMjk5NjkzOX0.-_pfSRXRvzy1HUwi-DRDTtfl4qoYv5f5wjlzgRnT4Q0";
var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
var ADS = [];

function $(id) { return document.getElementById(id); }
function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
function fr(n) { return Number(n).toLocaleString("fr-FR"); }
function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
var ICONS = [["oignon","🧅"],["tomate","🍅"],["pomme de terre","🥔"],["patate","🍠"],["carotte","🥕"],["piment","🌶️"],["aubergine","🍆"],["mais","🌽"],["maïs","🌽"],["arachide","🥜"],["mangue","🥭"],["banane","🍌"],["citron","🍋"],["pasteque","🍉"],["melon","🍈"],["chou","🥬"],["salade","🥬"],["concombre","🥒"],["ail","🧄"],["mil","🌾"],["sorgho","🌾"],["riz","🌾"],["niebe","🫘"],["haricot","🫘"],["gombo","🌿"],["bissap","🌺"],["manioc","🥔"]];
function iconFor(p) { var n = norm(p); for (var i = 0; i < ICONS.length; i++) if (n.indexOf(norm(ICONS[i][0])) !== -1) return ICONS[i][1]; return "🌱"; }
var SVG = {
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.200-7-11.500A7 7 0 0 1 19 9.500C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.800 7L4 20l1.100-4A8 8 0 1 1 20 12z"/></svg>',
  box: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  trash: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};
function skeleton(n) { var h = ""; for (var i = 0; i < n; i++) h += '<div class="ad sk" aria-hidden="true"></div>'; return h; }
// Colore les messages d'état (succès / erreur) selon leur contenu
function watchNotes() {
  var ok = /publiée|Merci|envoyé|enregistré/i, err = /impossible|invalide|incorrect|limite|déjà|erreur|identiques|exactement|trop|encore active/i;
  document.querySelectorAll(".note[role=status]").forEach(function (el) {
    new MutationObserver(function () {
      var t = el.textContent; el.setAttribute("data-k", err.test(t) ? "err" : ok.test(t) ? "ok" : "");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
}
function dbMsg(err, fallback) { return err && err.code === "P0001" && err.message ? err.message : fallback; }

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
function renderAds() {
  syncChips();
  var p = $("fProduit").value, z = $("fZone").value;
  var rows = ADS.filter(function (a) { return (!p || norm(a.produit) === p) && (!z || norm(a.zone) === z); });
  var box = $("list"), c = $("count");
  if (c) c.textContent = rows.length + (rows.length > 1 ? " annonces" : " annonce");
  if (!rows.length) { box.innerHTML = '<div class="empty">Aucune annonce pour ce filtre.<br>Changez de produit ou de zone, ou publiez la vôtre.</div>'; return; }
  box.innerHTML = rows.map(function (a) {
    var t = String(a.tel).replace(/\D/g, "");
    return '<article class="ad"><div class="ad-top"><span class="ico" aria-hidden="true">' + iconFor(a.produit) + '</span><div><h3>' + esc(a.produit) + '</h3><span class="zone">' + SVG.pin + esc(a.zone) + '</span></div></div>' +
      '<div class="pricebox"><span class="price">' + fr(a.prix) + ' <small>FCFA / kg</small></span></div>' +
      '<ul class="chips"><li>' + SVG.box + fr(a.qte) + ' kg disponibles</li><li' + (ageLabel(a.date) === "Aujourd’hui" ? ' class="new"' : '') + '>' + SVG.clock + ageLabel(a.date) + '</li></ul>' +
      '<div class="acts"><a class="btn" href="tel:+' + t + '">' + SVG.phone + 'Appeler</a><a class="btn alt wa" href="https://wa.me/' + t + '" rel="noopener">' + SVG.chat + 'WhatsApp</a></div></article>';
  }).join("");
}

// ---------- Accueil : prix du jour (médiane des 48 dernières heures) ----------
function ageLabel(iso) {
  var d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return "Aujourd’hui";
  if (d === 1) return "Hier";
  return "Il y a " + d + " jours";
}
async function loadPrices() {
  var body = $("prices");
  var res = await db.from("prix_du_jour").select("*").order("produit", { ascending: true }).limit(200);
  if (res.error) { console.error(res.error); body.innerHTML = '<tr><td colspan="4">Prix indisponibles pour le moment.</td></tr>'; return; }
  if (!res.data.length) { body.innerHTML = '<tr><td colspan="4">Aucun prix signalé ces 48 dernières heures.</td></tr>'; return; }
  body.innerHTML = res.data.map(function (r) {
    var n = r.nb_signalements;
    return '<tr><td data-label="Produit"><span class="pi">' + iconFor(r.produit) + '</span>' + esc(r.produit) + '</td><td data-label="Marché">' + esc(r.marche) + '</td><td data-label="Prix au kg"><strong>' + fr(r.prix_kg) + ' FCFA</strong></td><td data-label="Mis à jour">' +
      ageLabel(r.maj) + " · " + n + " signalement" + (n > 1 ? "s" : "") + "</td></tr>";
  }).join("");
}

async function initHome() {
  $("list").innerHTML = skeleton(3);
  loadPrices();
  var data = await loadAds();
  if (data === null) { $("list").innerHTML = '<div class="empty">Impossible de charger les annonces. Vérifiez votre connexion et rechargez la page.</div>'; return; }
  ADS = data;
  if ($("stat")) $("stat").textContent = ADS.length;
  fillSelect("fProduit", "produit"); fillSelect("fZone", "zone"); buildChips();
  $("fProduit").onchange = renderAds; $("fZone").onchange = renderAds;
  renderAds();
}

// ---------- Espace producteur : connexion + publication ----------
var mode = "login", currentUid = null;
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
  return { label: em || (u.phone ? "+" + u.phone.replace(/\D/g, "") : "connecté"), phone: String(u.phone || "").replace(/\D/g, "") };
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
    if (left <= 0) { clearInterval(btn._t); btn.disabled = false; btn.textContent = label; return; }
    btn.textContent = label + " (" + left + " s)"; left--;
  }
  tick(); btn._t = setInterval(tick, 1000);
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
  } else {
    $("mine").innerHTML = "";
  }
}

async function loadMine(uid) {
  var res = await db.from("annonces").select("*").eq("user_id", uid).order("created_at", { ascending: false });
  var box = $("mine");
  if (res.error) { box.innerHTML = '<div class="empty">Impossible de charger vos annonces.</div>'; return; }
  if (!res.data.length) { box.innerHTML = '<div class="empty">Vous n’avez pas encore d’annonce. Publiez la première ci-dessus.</div>'; return; }
  box.innerHTML = res.data.map(function (a) {
    var exp = a.expire_le ? new Date(a.expire_le) : null;
    var expired = exp && exp.getTime() < Date.now();
    return '<article class="ad"><div class="ad-top"><span class="ico" aria-hidden="true">' + iconFor(a.produit) + '</span><div><h3>' + esc(a.produit) + '</h3><span class="zone">' + SVG.pin + esc(a.zone) + '</span></div></div>' +
      '<div class="pricebox"><span class="price">' + fr(a.prix_kg) + ' <small>FCFA / kg</small></span></div>' +
      '<ul class="chips"><li>' + SVG.box + fr(a.quantite_kg) + ' kg</li>' + (exp ? (expired ? '<li class="warn">Expirée</li>' : '<li>' + SVG.clock + 'Expire le ' + exp.toLocaleDateString("fr-FR") + '</li>') : '') + '</ul>' +
      '<div class="acts"><button class="btn alt sm" data-del="' + Number(a.id) + '">Supprimer</button></div></article>';
  }).join("");
  box.querySelectorAll("[data-del]").forEach(function (b) {
    var armed = false, t;
    b.onclick = async function () {
      if (!armed) {
        armed = true; b.textContent = "Confirmer ?";
        t = setTimeout(function () { armed = false; b.textContent = "Supprimer"; }, 4000);
        return;
      }
      clearTimeout(t); b.disabled = true;
      var r = await db.from("annonces").delete().eq("id", b.getAttribute("data-del"));
      if (r.error) { console.error(r.error); b.disabled = false; armed = false; b.textContent = "Supprimer"; $("msg").textContent = "Suppression impossible."; return; }
      loadMine(uid);
    };
  });
}

function initPublish() {
  db.auth.onAuthStateChange(function (_e, session) { setTimeout(function () { setLoggedIn(session); }, 0); });

  function setMode(m) {
    mode = m;
    $("tabLogin").setAttribute("aria-selected", String(m === "login"));
    $("tabSignup").setAttribute("aria-selected", String(m === "signup"));
    show("pwd2Wrap", m === "signup"); show("forgot", m === "login");
    $("pwd").setAttribute("autocomplete", m === "login" ? "current-password" : "new-password");
    $("authBtn").textContent = m === "login" ? "Se connecter" : "Créer mon compte";
    $("authMsg").textContent = "";
  }
  $("tabLogin").onclick = function () { setMode("login"); };
  $("tabSignup").onclick = function () { setMode("signup"); };
  $("togglePwd").onclick = function () {
    var hide = $("pwd").type === "password";
    $("pwd").type = hide ? "text" : "password"; $("pwd2").type = hide ? "text" : "password";
    this.textContent = hide ? "Masquer le mot de passe" : "Afficher le mot de passe";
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
    var id = readIdentity(), pwd = $("pwd").value, msg = $("authMsg");
    if (!id) { msg.textContent = "Numéro ou e-mail invalide. Exemple : 77 123 45 67 ou nom@exemple.com."; return; }
    if (pwd.length < 6) { msg.textContent = "Le mot de passe doit contenir au moins 6 caractères."; return; }
    if (mode === "signup" && pwd !== $("pwd2").value) { msg.textContent = "Les deux mots de passe ne sont pas identiques."; return; }
    var label = btn.textContent; btn.disabled = true;
    msg.textContent = mode === "login" ? "Connexion…" : "Création du compte…";
    var r = mode === "login"
      ? await db.auth.signInWithPassword({ email: id.email, password: pwd })
      : await db.auth.signUp({ email: id.email, password: pwd, options: { data: id.meta } });
    if (r.error) {
      console.error(r.error);
      var t = String(r.error.message || "");
      if (r.error.status === 429) msg.textContent = "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
      else if (r.error.code === "weak_password") msg.textContent = "Mot de passe trop faible ou trop courant. Choisissez-en un autre.";
      else if (mode === "signup" && /already|registered|exists/i.test(t)) { setMode("login"); msg.textContent = "Ce numéro ou cet e-mail a déjà un compte : connectez-vous avec votre mot de passe."; }
      else if (mode === "login") msg.textContent = "Identifiant ou mot de passe incorrect.";
      else msg.textContent = "Création impossible pour le moment. Vérifiez le numéro ou l’e-mail et réessayez.";
      startCooldown(btn, 3, label); return;
    }
    btn.disabled = false;
    if (mode === "signup" && !r.data.session) { msg.textContent = "Compte créé, mais la confirmation par e-mail est encore active dans Supabase : voir le README (Confirm email à désactiver)."; return; }
    msg.textContent = ""; $("pwd").value = ""; $("pwd2").value = "";
  };
  $("logout").onclick = function () { db.auth.signOut(); };

  $("form").onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(e.target), tel = normalizePhone(f.get("tel")).replace(/\D/g, "");
    if (!tel) { $("msg").textContent = "Numéro invalide : 9 chiffres (77 123 45 67) ou avec l’indicatif (221…)."; return; }
    var btn = e.target.querySelector("button"); btn.disabled = true; $("msg").textContent = "Publication en cours…";
    var r = await db.from("annonces").insert({
      produit: String(f.get("produit")).trim(), quantite_kg: Math.round(Number(f.get("qte"))),
      prix_kg: Math.round(Number(f.get("prix"))), zone: String(f.get("zone")).trim(), telephone: tel
    });
    btn.disabled = false;
    if (r.error) { console.error(r.error); $("msg").textContent = dbMsg(r.error, "Publication impossible. Vérifiez les champs et votre connexion."); return; }
    var keep = $("tel").value; e.target.reset(); $("tel").value = keep;
    $("msg").textContent = "Annonce publiée (visible 30 jours)."; loadMine(currentUid);
  };

  $("priceForm").onsubmit = async function (e) {
    e.preventDefault();
    var f = new FormData(e.target), btn = e.target.querySelector("button"); btn.disabled = true;
    var r = await db.from("prix_marche").insert({
      produit: String(f.get("produit")).trim(), marche: String(f.get("marche")).trim(), prix_kg: Math.round(Number(f.get("prix")))
    });
    btn.disabled = false;
    if (r.error) { console.error(r.error); $("priceMsg").textContent = dbMsg(r.error, "Envoi impossible. Vérifiez les champs et votre connexion."); return; }
    e.target.reset(); $("priceMsg").textContent = "Merci, le prix est enregistré.";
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
  box.innerHTML = '<button type="button" class="chip" data-i="0" aria-pressed="true">Tous <span class="n">' + ADS.length + '</span></button>' +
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

watchNotes();
initNav();
initReveal();
if ($("list")) initHome();
if ($("form")) initPublish();
