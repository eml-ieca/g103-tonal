const COPIA = "tonal-v1";
const ARCHIVOS = ["./", "index.html", "style.css", "script.js", "manifest.json", "icon-192.png"];

self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(COPIA).then(function (copia) {
      return copia.addAll(ARCHIVOS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (evento) {
  evento.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (evento) {
  if (evento.request.method !== "GET") return;
  evento.respondWith(
    fetch(evento.request)
      .then(function (respuesta) {
        const duplicado = respuesta.clone();
        caches.open(COPIA).then(function (copia) {
          copia.put(evento.request, duplicado);
        });
        return respuesta;
      })
      .catch(function () {
        return caches.match(evento.request);
      })
  );
});
