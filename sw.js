/* Cartões de Território — service worker do aplicativo instalável (PWA).
   Na republicação no GitHub Pages, este arquivo vai para a RAIZ do
   repositório (ao lado do index.html), para controlar o caminho
   /cartoes-de-territorio/. Ele só guarda cópias dos arquivos do
   aplicativo para abrir pelo ícone e funcionar offline; a biblioteca
   de cartões continua no localStorage do navegador, sem ser tocada. */
"use strict";

var CACHE = "cartoes-territorio-v19";
var APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./assets/sao-marcos-1.png",
  "./assets/santa-vitoria-6-sem-borda.jpg",
  "./assets/estancia-wolf-7.png",
  "./assets/frades-2-original.png",
  "./assets/residencial-sol-nascente-2.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* Um arquivo faltando não pode derrubar a instalação inteira. */
      return Promise.all(APP_SHELL.map(function (url) {
        return cache.add(url).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    /* Página: rede primeiro (republicação aparece na próxima abertura),
       cache como reserva para abrir offline pelo ícone. */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (cached) {
          return cached || caches.match("./");
        });
      })
    );
    return;
  }

  /* Demais arquivos do aplicativo: cache primeiro, atualizando atrás. */
  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
