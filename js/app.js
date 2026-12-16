// Connexion Supabase (la clé « anon » peut être publique : la sécurité vient des règles RLS)
var SUPABASE_URL = "https://gilmatfafoijjpxvwvdi.supabase.co";
var SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdpbG1hdGZhZm9pampweHZ3dmRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MjA5MzksImV4cCI6MjExMjk5NjkzOX0.-_pfSRXRvzy1HUwi-DRDTtfl4qoYv5f5wjlzgRnT4Q0";
var db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

var ADS = [];
var PRICES = [
  ["Oignon","Marché de Thiès",340,"Aujourd’hui"],
  ["Tomate","Marché de Thiès",410,"Aujourd’hui"],
  ["Arachide","Marché de Tivaouane",470,"Hier"],
  ["Mil","Marché de Mbour",310,"Hier"]
];

function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }

async function loadAds() {
  var res = await db.from("annonces").select("*").order("created_at", { ascending: false });
  if (res.error) { console.error(res.error); return null; }
  return res.data.map(function (r) {
    return { produit: r.produit, qte: r.quantite_kg, prix: r.prix_kg, zone: r.zone, tel: r.telephone };
  });
}

function fillSelect(id, key) {
  var el = document.getElementById(id), cur = el.value, seen = {};
  while (el.options.length > 1) el.remove(1);
  ADS.forEach(function (a) {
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
  var p = document.getElementById("fProduit").value;
  var z = document.getElementById("fZone").value;
  var rows = ADS.filter(function (a) { return (!p || a.produit === p) && (!z || a.zone === z); });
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

async function initHome() {
  var box = document.getElementById("list");
  box.innerHTML = '<div class="empty">Chargement des annonces…</div>';
  var data = await loadAds();
  if (data === null) {
    box.innerHTML = '<div class="empty">Impossible de charger les annonces. Vérifiez votre connexion et rechargez la page.</div>';
  } else {
    ADS = data;
    fillSelect("fProduit", "produit");
    fillSelect("fZone", "zone");
    document.getElementById("fProduit").onchange = renderAds;
    document.getElementById("fZone").onchange = renderAds;
    renderAds();
  }
  document.getElementById("prices").innerHTML = PRICES.map(function (r) {
    return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td><strong>" + r[2] + " FCFA</strong></td><td>" + r[3] + "</td></tr>";
  }).join("");
}

function initPublish() {
  var msg = document.getElementById("msg");
  document.getElementById("form").onsubmit = async function (e) {
    e.preventDefault();
    var form = e.target, f = new FormData(form);
    var tel = String(f.get("tel")).replace(/\D/g, "");
    if (tel.length < 9 || tel.length > 15) {
      msg.textContent = "Numéro invalide : entrez 9 à 15 chiffres avec l’indicatif, par exemple 221771234567.";
      return;
    }
    var btn = form.querySelector("button");
    btn.disabled = true;
    msg.textContent = "Publication en cours…";
    var res = await db.from("annonces").insert({
      produit: String(f.get("produit")).trim(),
      quantite_kg: Number(f.get("qte")),
      prix_kg: Number(f.get("prix")),
      zone: String(f.get("zone")).trim(),
      telephone: tel
    });
    if (res.error) {
      console.error(res.error);
      msg.textContent = "Publication impossible. Vérifiez les champs et votre connexion, puis réessayez.";
      btn.disabled = false;
      return;
    }
    window.location.href = "index.html#annonces";
  };
}

if (document.getElementById("list")) initHome();
if (document.getElementById("form")) initPublish();
