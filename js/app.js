// Données et stockage (à remplacer par Supabase plus tard)
var KEY = "ndaw-mbay-ads";
var SEED = [
  {produit:"Oignon",   qte:800,  prix:350, zone:"Notto",     tel:"221770000001"},
  {produit:"Tomate",   qte:300,  prix:420, zone:"Mboro",     tel:"221770000002"},
  {produit:"Arachide", qte:1500, prix:480, zone:"Thiès",     tel:"221770000003"},
  {produit:"Mil",      qte:600,  prix:300, zone:"Tivaouane", tel:"221770000004"}
];
var PRICES = [
  ["Oignon","Marché de Thiès",340,"Aujourd’hui"],
  ["Tomate","Marché de Thiès",410,"Aujourd’hui"],
  ["Arachide","Marché de Tivaouane",470,"Hier"],
  ["Mil","Marché de Mbour",310,"Hier"]
];

function loadMine() {
  try { var a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; }
  catch (e) { return []; }
}
function saveMine(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
}
function allAds() { return loadMine().concat(SEED); }

function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }

// Page d'accueil
function fillSelect(id, key, ads) {
  var el = document.getElementById(id), cur = el.value, seen = {};
  while (el.options.length > 1) el.remove(1);
  ads.forEach(function (a) {
    if (!seen[a[key]]) {
      seen[a[key]] = 1;
      var o = document.createElement("option");
      o.value = o.textContent = a[key];
      el.appendChild(o);
    }
  });
  el.value = cur;
}

function renderAds() {
  var ads = allAds();
  var p = document.getElementById("fProduit").value;
  var z = document.getElementById("fZone").value;
  var rows = ads.filter(function (a) { return (!p || a.produit === p) && (!z || a.zone === z); });
  var box = document.getElementById("list");
  if (!rows.length) {
    box.innerHTML = '<div class="empty">Aucune annonce pour ce filtre. Changez de produit ou de zone, ou publiez la vôtre.</div>';
    return;
  }
  box.innerHTML = rows.map(function (a) {
    var t = String(a.tel).replace(/\D/g, "");
    return '<article class="ad"><h3>' + esc(a.produit) + '</h3>' +
      '<div class="price">' + Number(a.prix).toLocaleString("fr-FR") + ' FCFA/kg</div>' +
      '<div class="meta">' + Number(a.qte).toLocaleString("fr-FR") + ' kg disponibles · ' + esc(a.zone) + '</div>' +
      '<div class="acts"><a class="btn" href="tel:+' + t + '">Appeler</a>' +
      '<a class="btn alt" href="https://wa.me/' + t + '">WhatsApp</a></div></article>';
  }).join("");
}

function initHome() {
  var ads = allAds();
  fillSelect("fProduit", "produit", ads);
  fillSelect("fZone", "zone", ads);
  document.getElementById("fProduit").onchange = renderAds;
  document.getElementById("fZone").onchange = renderAds;
  document.getElementById("prices").innerHTML = PRICES.map(function (r) {
    return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td><strong>" + r[2] + " FCFA</strong></td><td>" + r[3] + "</td></tr>";
  }).join("");
  renderAds();
}

// Page de publication
function initPublish() {
  document.getElementById("form").onsubmit = function (e) {
    e.preventDefault();
    var a = {};
    new FormData(e.target).forEach(function (v, k) { a[k] = v; });
    a.produit = a.produit.trim();
    a.zone = a.zone.trim();
    var mine = loadMine();
    mine.unshift(a);
    saveMine(mine);
    window.location.href = "index.html#annonces";
  };
}

if (document.getElementById("list")) initHome();
if (document.getElementById("form")) initPublish();
