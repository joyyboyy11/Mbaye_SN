/* ==========================================================
   Suuf – interface d'administration (admin.html)
   La sécurité est dans la base de données (schema_v4_admin.sql) : cette page
   ne fait qu'appeler des fonctions que Supabase refuse à tout non-administrateur.
   Dépend de app.js (db, $, esc, num, norm, say, show, normalizePhone, phoneToEmail, fmtPhone, accountInfo).
   ========================================================== */
(function () {
  if (!$("adminRoot")) return;
  var USERS = [], UMAP = {}, ANN = [], PRIX = [], LOG = [], loaded = {}, started = false, curUid = null;
  var TABS = ["dash", "annonces", "prix", "users", "log"];

  // ---------- Outils ----------
  function fdate(s) { return s ? new Date(s).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—"; }
  function fail(err) { console.error(err); return (err && err.message) ? err.message : "Action impossible pour le moment."; }
  var msgTimer;
  function flash(msg, kind) {
    say("adminMsg", msg, kind); clearTimeout(msgTimer);
    if (msg) msgTimer = setTimeout(function () { say("adminMsg", "", ""); }, 7000);
  }
  function userLabel(u) {
    var d = String(u.tel || "").replace(/\D/g, "");
    if (!d && u.mail && u.mail.slice(-(LOGIN_DOMAIN.length + 1)) === "@" + LOGIN_DOMAIN) d = u.mail.split("@")[0].replace(/\D/g, "");
    return d ? fmtPhone(d) : (u.mail || String(u.uid).slice(0, 8));
  }
  function who(uid) { var u = UMAP[uid]; return u ? userLabel(u) : (uid ? String(uid).slice(0, 8) : "—"); }
  function pill(text, kind) { return '<span class="pill ' + kind + '">' + esc(text) + '</span>'; }
  function median(arr) { var s = arr.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  // Confirmation en deux clics (le texte du bouton change pendant 4 secondes)
  function twoStep(btn, fn) {
    if (btn._armed) { clearTimeout(btn._tm); btn._armed = false; btn.textContent = btn._label; fn(); return; }
    btn._armed = true; btn._label = btn.textContent; btn.textContent = "Confirmer ?";
    btn._tm = setTimeout(function () { btn._armed = false; btn.textContent = btn._label; }, 4000);
  }
  // Export CSV (les cellules qui commencent par = + - @ sont neutralisées contre l'injection de formules)
  function cell(v) {
    var s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function downloadCsv(name, rows, cols) {
    var text = cols.join(";") + "\n" + rows.map(function (r) { return cols.map(function (c) { return cell(r[c]); }).join(";"); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function emptyRow(cols, text) { return '<tr><td colspan="' + cols + '">' + text + '</td></tr>'; }

  // ---------- Connexion ----------
  function readIdentity() {
    var raw = $("gId").value.trim();
    if (raw.indexOf("@") !== -1) { var em = raw.toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? { email: em } : null; }
    var d = normalizePhone(raw).replace(/\D/g, ""); return d ? { email: phoneToEmail(d) } : null;
  }
  $("gateForm").onsubmit = async function (e) {
    e.preventDefault();
    var id = readIdentity(), btn = $("gBtn"), pwd = $("gPwd").value;
    if (!id) { say("gateMsg", "Numéro ou e-mail invalide.", "err"); return; }
    btn.disabled = true; say("gateMsg", "Connexion…", "");
    var r = await db.auth.signInWithPassword({ email: id.email, password: pwd });
    btn.disabled = false;
    if (r.error) { console.error(r.error); say("gateMsg", r.error.status === 429 ? "Trop de tentatives. Patientez quelques minutes." : "Identifiant ou mot de passe incorrect.", "err"); return; }
    say("gateMsg", "", ""); $("gPwd").value = "";
  };
  $("adminLogout").onclick = $("deniedLogout").onclick = function () { db.auth.signOut(); };

  async function enter(session) {
    var uid = session ? session.user.id : null;
    if (started && uid === curUid) return;   // renouvellement du jeton
    started = true; curUid = uid;
    loaded = {}; USERS = []; UMAP = {}; ANN = []; PRIX = []; LOG = [];
    show("gate", !session); show("denied", false); show("panel", false); show("adminLogout", !!session);
    if (!session) return;
    var r = await db.rpc("is_admin");
    if (r.error || r.data !== true) { show("denied", true); return; }
    $("adminWho").textContent = accountInfo(session.user).label;
    show("panel", true);
    await loadUsers();
    selectTab("dash");
  }
  db.auth.onAuthStateChange(function (_e, session) { setTimeout(function () { enter(session); }, 0); });

  // ---------- Onglets ----------
  function selectTab(t) {
    document.querySelectorAll("#adminTabs button").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-tab") === t)); });
    TABS.forEach(function (x) { show("tab-" + x, x === t); });
    if (!loaded[t]) ({ dash: loadDash, annonces: loadAnnonces, prix: loadPrix, users: loadUsers, log: loadLog })[t]();
  }
  document.querySelectorAll("#adminTabs button").forEach(function (b) { b.onclick = function () { selectTab(b.getAttribute("data-tab")); }; });

  // ---------- Tableau de bord ----------
  var KPIS = [
    ["annonces_actives", "Annonces en ligne", ""], ["annonces_7j", "Nouvelles annonces (7 j)", ""], ["prix_48h", "Prix signalés (48 h)", ""],
    ["comptes", "Comptes", ""], ["comptes_7j", "Nouveaux comptes (7 j)", ""], ["annonces_total", "Annonces (total)", ""],
    ["annonces_masquees", "Annonces masquées", "warn"], ["annonces_expirees", "Annonces expirées", ""], ["bannis", "Comptes suspendus", "warn"]
  ];
  async function loadDash() {
    var r = await db.rpc("admin_stats");
    if (r.error) { flash(fail(r.error), "err"); return; }
    loaded.dash = true;
    $("kpis").innerHTML = KPIS.map(function (k) {
      return '<div class="kpi' + (k[2] && Number(r.data[k[0]]) > 0 ? " " + k[2] : "") + '"><b>' + num(r.data[k[0]] || 0) + '</b><span>' + k[1] + '</span></div>';
    }).join("");
  }

  // ---------- Annonces ----------
  function annKey(a) { return a.masquee ? "masquee" : (new Date(a.expire_le) <= new Date() ? "expiree" : "active"); }
  var ANN_LABEL = { active: ["Active", "ok"], masquee: ["Masquée", "off"], expiree: ["Expirée", "warn"] };
  async function loadAnnonces() {
    var r = await db.from("annonces").select("*").order("created_at", { ascending: false }).limit(500);
    if (r.error) { flash(fail(r.error), "err"); return; }
    ANN = r.data; loaded.annonces = true; renderAnnonces();
  }
  function annFiltered() {
    var q = norm($("aSearch").value), st = $("aState").value;
    return ANN.filter(function (a) {
      if (st && annKey(a) !== st) return false;
      return !q || norm([a.produit, a.zone, a.telephone, who(a.user_id)].join(" ")).indexOf(q) !== -1;
    });
  }
  function renderAnnonces() {
    var rows = annFiltered();
    $("aCount").textContent = rows.length + " / " + ANN.length;
    $("aBody").innerHTML = rows.length ? rows.map(function (a) {
      var k = annKey(a), lab = ANN_LABEL[k], tel = String(a.telephone).replace(/\D/g, "");
      return '<tr><td data-label="Annonce"><strong>' + esc(a.produit) + '</strong><br><small>' + esc(a.zone) + '</small></td>' +
        '<td data-label="Prix · quantité">' + num(a.prix_kg) + ' FCFA/kg<br><small>' + num(a.quantite_kg) + ' kg</small></td>' +
        '<td data-label="Téléphone"><a href="tel:+' + tel + '">' + esc(fmtPhone(tel)) + '</a></td>' +
        '<td data-label="Publiée">' + fdate(a.created_at) + '<br><small>expire ' + fdate(a.expire_le) + '</small></td>' +
        '<td data-label="État">' + pill(lab[0], lab[1]) + '</td>' +
        '<td data-label="Auteur"><button type="button" class="link" data-act="goto-user" data-uid="' + esc(a.user_id) + '">' + esc(who(a.user_id)) + '</button></td>' +
        '<td class="acts" data-label=""><button type="button" class="btn alt sm" data-act="' + (a.masquee ? "a-show" : "a-hide") + '" data-id="' + Number(a.id) + '">' + (a.masquee ? "Afficher" : "Masquer") + '</button>' +
        '<button type="button" class="btn danger sm" data-act="a-del" data-id="' + Number(a.id) + '">Supprimer</button></td></tr>';
    }).join("") : emptyRow(7, "Aucune annonce ne correspond.");
  }
  $("aSearch").oninput = $("aState").onchange = renderAnnonces;
  $("aRefresh").onclick = function () { loadAnnonces(); };
  $("aCsv").onclick = function () {
    downloadCsv("annonces.csv", annFiltered(), ["id", "produit", "quantite_kg", "prix_kg", "zone", "telephone", "created_at", "expire_le", "masquee", "user_id"]);
  };

  // ---------- Prix signalés ----------
  async function loadPrix() {
    var r = await db.from("prix_marche").select("*").order("created_at", { ascending: false }).limit(300);
    if (r.error) { flash(fail(r.error), "err"); return; }
    PRIX = r.data; loaded.prix = true; renderPrix();
  }
  // Un prix est « suspect » s'il est 3 fois supérieur ou inférieur à la médiane du même produit (au moins 3 signalements)
  function prixFlags() {
    var g = {}, flags = {};
    PRIX.forEach(function (p) { (g[norm(p.produit)] = g[norm(p.produit)] || []).push(p.prix_kg); });
    PRIX.forEach(function (p) {
      var arr = g[norm(p.produit)]; if (arr.length < 3) return;
      var m = median(arr); if (p.prix_kg > 3 * m || p.prix_kg < m / 3) flags[p.id] = Math.round(m);
    });
    return flags;
  }
  function renderPrix() {
    var q = norm($("pSearch").value), only = $("pSuspect").checked, flags = prixFlags();
    var rows = PRIX.filter(function (p) {
      if (only && !flags[p.id]) return false;
      return !q || norm([p.produit, p.marche, who(p.user_id)].join(" ")).indexOf(q) !== -1;
    });
    $("pCount").textContent = rows.length + " / " + PRIX.length;
    $("pBody").innerHTML = rows.length ? rows.map(function (p) {
      return '<tr><td data-label="Produit"><strong>' + esc(p.produit) + '</strong></td><td data-label="Marché">' + esc(p.marche) + '</td>' +
        '<td data-label="Prix"><strong>' + num(p.prix_kg) + ' FCFA/kg</strong></td><td data-label="Date">' + fdate(p.created_at) + '</td>' +
        '<td data-label="Auteur"><button type="button" class="link" data-act="goto-user" data-uid="' + esc(p.user_id) + '">' + esc(who(p.user_id)) + '</button></td>' +
        '<td data-label="Alerte">' + (flags[p.id] ? pill("Suspect (médiane " + num(flags[p.id]) + ")", "warn") : "") + '</td>' +
        '<td class="acts" data-label=""><button type="button" class="btn danger sm" data-act="p-del" data-id="' + Number(p.id) + '">Supprimer</button></td></tr>';
    }).join("") : emptyRow(7, "Aucun signalement ne correspond.");
  }
  $("pSearch").oninput = $("pSuspect").onchange = renderPrix;
  $("pRefresh").onclick = function () { loadPrix(); };

  // ---------- Utilisateurs ----------
  async function loadUsers() {
    var r = await db.rpc("admin_utilisateurs", { p_limite: 500 });
    if (r.error) { flash(fail(r.error), "err"); return; }
    USERS = r.data || []; UMAP = {}; USERS.forEach(function (u) { UMAP[u.uid] = u; });
    loaded.users = true; renderUsers();
  }
  function renderUsers() {
    var q = norm($("uSearch").value), st = $("uState").value;
    var rows = USERS.filter(function (u) {
      if (st === "banni" && !u.banni) return false;
      if (st === "admin" && !u.est_admin) return false;
      return !q || norm([userLabel(u), u.mail, u.tel, u.uid].join(" ")).indexOf(q) !== -1;
    });
    $("uCount").textContent = rows.length + " / " + USERS.length;
    $("uBody").innerHTML = rows.length ? rows.map(function (u) {
      var status = u.est_admin ? pill("Admin", "gold") : (u.banni ? pill("Suspendu", "warn") : pill("Actif", "ok"));
      var acts = u.est_admin || u.uid === curUid ? "" :
        (u.banni ? '<button type="button" class="btn alt sm" data-act="u-unban" data-uid="' + esc(u.uid) + '">Réactiver</button>'
                 : '<button type="button" class="btn alt sm" data-act="u-ban" data-uid="' + esc(u.uid) + '">Suspendre</button>') +
        '<button type="button" class="btn danger sm" data-act="u-del" data-uid="' + esc(u.uid) + '">Supprimer</button>';
      return '<tr><td data-label="Compte"><strong>' + esc(userLabel(u)) + '</strong><br><small>' + esc(String(u.uid).slice(0, 8)) + (u.mail && u.mail.slice(-(LOGIN_DOMAIN.length + 1)) !== "@" + LOGIN_DOMAIN ? ' · ' + esc(u.mail) : '') + '</small></td>' +
        '<td data-label="Inscrit">' + fdate(u.cree_le) + '</td><td data-label="Dernière connexion">' + fdate(u.derniere_connexion) + '</td>' +
        '<td data-label="Annonces">' + num(u.nb_annonces) + '</td><td data-label="Prix signalés">' + num(u.nb_prix) + '</td>' +
        '<td data-label="Statut">' + status + '</td><td class="acts" data-label="">' + acts + '</td></tr>';
    }).join("") : emptyRow(7, "Aucun compte ne correspond.");
  }
  $("uSearch").oninput = $("uState").onchange = renderUsers;
  $("uRefresh").onclick = function () { loadUsers(); };
  $("uCsv").onclick = function () {
    downloadCsv("comptes.csv", USERS, ["uid", "mail", "tel", "cree_le", "derniere_connexion", "nb_annonces", "nb_prix", "banni", "est_admin"]);
  };

  // ---------- Journal ----------
  var ACTIONS = { masquer_annonce: "Annonce masquée", afficher_annonce: "Annonce réaffichée", supprimer_annonce: "Annonce supprimée", supprimer_prix: "Prix supprimé",
    suspendre_compte: "Compte suspendu", reactiver_compte: "Compte réactivé", supprimer_compte: "Compte supprimé" };
  async function loadLog() {
    var r = await db.from("admin_log").select("*").order("created_at", { ascending: false }).limit(200);
    if (r.error) { flash(fail(r.error), "err"); return; }
    LOG = r.data; loaded.log = true;
    $("lBody").innerHTML = LOG.length ? LOG.map(function (l) {
      var d = l.detail ? Object.keys(l.detail).map(function (k) { return k + " : " + (k === "user_id" ? who(l.detail[k]) : l.detail[k]); }).join(" · ") : "";
      var cible = /^[0-9a-f]{8}-/.test(l.cible || "") ? who(l.cible) : (l.cible || "");
      return '<tr><td data-label="Date">' + fdate(l.created_at) + '</td><td data-label="Admin">' + esc(who(l.admin_id)) + '</td>' +
        '<td data-label="Action"><strong>' + esc(ACTIONS[l.action] || l.action) + '</strong></td><td data-label="Cible">' + esc(cible) + '</td><td data-label="Détail"><small>' + esc(d) + '</small></td></tr>';
    }).join("") : emptyRow(5, "Le journal est vide.");
  }
  $("lRefresh").onclick = function () { loadLog(); };

  // ---------- Actions (délégation de clics) ----------
  async function rpc(name, args, okMsg, after) {
    var r = await db.rpc(name, args);
    if (r.error) { flash(fail(r.error), "err"); return false; }
    flash(okMsg, "ok"); loaded.dash = false; loaded.log = false; if (after) after();
    return true;
  }
  $("panel").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
    var act = b.getAttribute("data-act"), id = Number(b.getAttribute("data-id")), uid = b.getAttribute("data-uid");
    if (act === "goto-user") { $("uSearch").value = String(uid).slice(0, 8); $("uState").value = ""; renderUsers(); selectTab("users"); return; }
    if (act === "a-hide" || act === "a-show") {
      var hide = act === "a-hide";
      rpc("admin_masquer_annonce", { p_id: id, p_masquer: hide }, hide ? "Annonce masquée : elle n'est plus visible du public." : "Annonce de nouveau visible.", function () {
        ANN.forEach(function (a) { if (a.id === id) a.masquee = hide; }); renderAnnonces();
      });
    } else if (act === "a-del") {
      twoStep(b, function () { rpc("admin_supprimer_annonce", { p_id: id }, "Annonce supprimée.", function () { ANN = ANN.filter(function (a) { return a.id !== id; }); renderAnnonces(); }); });
    } else if (act === "p-del") {
      twoStep(b, function () { rpc("admin_supprimer_prix", { p_id: id }, "Signalement de prix supprimé.", function () { PRIX = PRIX.filter(function (p) { return p.id !== id; }); renderPrix(); }); });
    } else if (act === "u-ban") {
      var raison = window.prompt("Raison de la suspension (visible seulement dans le journal) :", "");
      if (raison === null) return;
      rpc("admin_bannir", { p_user: uid, p_raison: raison }, "Compte suspendu : ses annonces sont masquées et il ne peut plus publier.", function () { loaded.annonces = false; loadUsers(); });
    } else if (act === "u-unban") {
      twoStep(b, function () { rpc("admin_debannir", { p_user: uid }, "Compte réactivé (ses annonces restent masquées jusqu'à ce que vous les réaffichiez).", function () { loadUsers(); }); });
    } else if (act === "u-del") {
      var u = UMAP[uid];
      if (!window.confirm("Supprimer définitivement le compte " + (u ? userLabel(u) : uid) + " ainsi que toutes ses annonces et tous ses signalements de prix ?\n\nCette action est irréversible.")) return;
      rpc("admin_supprimer_utilisateur", { p_user: uid }, "Compte et données supprimés.", function () { loaded.annonces = false; loaded.prix = false; loadUsers(); });
    }
  });
})();
