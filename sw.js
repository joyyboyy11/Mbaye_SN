/* Suuf – service worker : le site s'ouvre même avec une connexion faible ou coupée.
   Quand vous publiez une nouvelle version du site, changez le numéro ci-dessous (suuf-v2, v3…). */
var CACHE = "suuf-v1";
var SHELL = ["./", "index.html", "publier.html", "legal.html", "css/style.css", "js/app.js", "js/i18n.js", "js/site.js",
  "js/supabase.min.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return; // Supabase, polices… : le navigateur s'en charge
  if (req.mode === "navigate") {
    // pages : réseau d'abord, copie enregistrée si hors connexion
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (m) { return m || caches.match("index.html"); });
    }));
    return;
  }
  // fichiers du site : copie enregistrée tout de suite, mise à jour en arrière-plan
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
