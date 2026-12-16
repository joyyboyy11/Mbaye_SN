var SUPABASE_URL = "https://gilmatfafoijjpxvwvdi.supabase.co";
var SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpbG1hdGZhZm9pampweHZ3dmRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MjA5MzksImV4cCI6MjExMjk5NjkzOX0.-_pfSRXRvzy1HUwi-DRDTtfl4qoYv5f5wjlzgRnT4Q0";
var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
var ADS = [];

function $(id) { return document.getElementById(id); }
function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
function fr(n) { return Number(n).toLocaleString("fr-FR"); }
function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
function dbMsg(err, fallback) { return err && err.code === "P0001" && err.message ? err.message : fallback; }

// ---------- Accueil : annonces ----------
async function loadAds() {
  var res = await db.from("annonces")
    .select("produit,quantite_kg,prix_kg,zone,telephone,created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (res.error) { console.error(res.error); return null; }
  return res.data.map(function (r) {
    return { produit: r.produit, qte: r.quantite_kg, prix: r.prix_kg, zone: r.zone, tel: r.telephone };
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
  var p = $("fProduit").value, z = $("fZone").value;
  var rows = ADS.filter(function (a) { return (!p || norm(a.produit) === p) && (!z || norm(a.zone) === z); });
  var box = $("list");
  if (!rows.length) { box.innerHTML = '<div class="empty">Aucune annonce pour ce filtre. Changez de produit ou de zone, ou publiez la vôtre.</div>'; return; }
  box.innerHTML = rows.map(function (a) {
    var t = String(a.tel).replace(/\D/g, "");
    return '<article class="ad"><h3>' + esc(a.produit) + '</h3><div class="price">' + fr(a.prix) + ' FCFA/kg</div>' +
      '<div class="meta">' + fr(a.qte) + ' kg disponibles · ' + esc(a.zone) + '</div>' +
      '<div class="acts"><a class="btn" href="tel:+' + t + '">Appeler</a><a class="btn alt" href="https://wa.me/' + t + '">WhatsApp</a></div></article>';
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
    return "<tr><td>" + esc(r.produit) + "</td><td>" + esc(r.marche) + "</td><td><strong>" + fr(r.prix_kg) + " FCFA</strong></td><td>" +
      ageLabel(r.maj) + " · " + n + " signalement" + (n > 1 ? "s" : "") + "</td></tr>";
  }).join("");
}

async function initHome() {
  $("list").innerHTML = '<div class="empty">Chargement des annonces…</div>';
  loadPrices();
  var data = await loadAds();
  if (data === null) { $("list").innerHTML = '<div class="empty">Impossible de charger les annonces. Vérifiez votre connexion et rechargez la page.</div>'; return; }
  ADS = data;
  fillSelect("fProduit", "produit"); fillSelect("fZone", "zone");
  $("fProduit").onchange = renderAds; $("fZone").onchange = renderAds;
  renderAds();
}

// ---------- Espace producteur : connexion + publication ----------
var phoneFull = "", currentUid = null, cooldownTimer = null;
function normalizePhone(v) {
  var d = String(v).replace(/\D/g, "");
  if (d.length === 9 && d.charAt(0) === "7") d = "221" + d; // numéro sénégalais sans indicatif
  return d.length >= 9 && d.length <= 15 ? "+" + d : "";
}
function show(id, on) { $(id).classList.toggle("hidden", !on); }

function startCooldown(btn, seconds, label) {
  clearInterval(cooldownTimer);
  var left = seconds; btn.disabled = true;
  function tick() {
    if (left <= 0) { clearInterval(cooldownTimer); btn.disabled = false; btn.textContent = label; return; }
    btn.textContent = label + " (" + left + " s)"; left--;
  }
  tick(); cooldownTimer = setInterval(tick, 1000);
}

function setLoggedIn(session) {
  var uid = session ? session.user.id : null;
  if (uid === currentUid && (!!session) === !$("app").classList.contains("hidden")) return; // ex. renouvellement du jeton
  currentUid = uid;
  show("authBox", !session); show("app", !!session);
  if (session) {
    $("who").textContent = session.user.phone ? "+" + session.user.phone.replace(/^\+/, "") : "connecté";
    if (!$("tel").value && session.user.phone) $("tel").value = session.user.phone.replace(/\D/g, "");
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
    var info = exp ? (expired ? " · <strong>Expirée</strong>" : " · expire le " + exp.toLocaleDateString("fr-FR")) : "";
    return '<article class="ad"><h3>' + esc(a.produit) + '</h3><div class="meta">' + fr(a.quantite_kg) + ' kg · ' + fr(a.prix_kg) + ' FCFA/kg · ' + esc(a.zone) + info + '</div>' +
      '<div class="acts"><button class="btn alt" data-del="' + Number(a.id) + '">Supprimer</button></div></article>';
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

  $("phoneForm").onsubmit = async function (e) {
    e.preventDefault();
    var btn = e.target.querySelector("button");
    if (btn.disabled) return;
    phoneFull = normalizePhone($("phone").value);
    if (!phoneFull) { $("authMsg").textContent = "Numéro invalide. Exemple : 77 123 45 67 ou 221771234567."; return; }
    btn.disabled = true; $("authMsg").textContent = "Envoi du code…";
    var r = await db.auth.signInWithOtp({ phone: phoneFull });
    if (r.error) { console.error(r.error); $("authMsg").textContent = "Envoi du code impossible. Vérifiez le numéro et réessayez dans une minute."; startCooldown(btn, 30, "Recevoir le code par SMS"); return; }
    startCooldown(btn, 60, "Recevoir le code par SMS");
    show("phoneForm", false); show("codeForm", true);
    $("authMsg").textContent = "Un code a été envoyé par SMS au " + phoneFull + ".";
  };
  $("codeForm").onsubmit = async function (e) {
    e.preventDefault();
    var btn = e.target.querySelector("button[type=submit]");
    if (btn.disabled) return;
    btn.disabled = true; $("authMsg").textContent = "Vérification…";
    var r = await db.auth.verifyOtp({ phone: phoneFull, token: $("code").value.trim(), type: "sms" });
    btn.disabled = false;
    if (r.error) { console.error(r.error); $("authMsg").textContent = "Code incorrect ou expiré. Vérifiez-le ou demandez un nouveau code."; return; }
    $("authMsg").textContent = ""; $("code").value = "";
  };
  $("changeNum").onclick = function () { show("codeForm", false); show("phoneForm", true); $("authMsg").textContent = ""; };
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

if ($("list")) initHome();
if ($("form")) initPublish();
