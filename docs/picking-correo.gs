/**
 * OpsPulse · Carga automática de «DATA PICKING FAP» desde Gmail.
 * Pegar en https://script.google.com (con la cuenta de Gmail que recibe los correos).
 * 1) Completa APP_URL y TOKEN (el token se pide al admin de OpsPulse; NO lo subas a ningún repositorio).
 * 2) Ejecuta «instalar» una vez y acepta los permisos.
 */
const APP_URL = "https://TU-APP.vercel.app/api/ingesta/picking";
const TOKEN = "PEGAR_TOKEN_AQUI";
const ETIQUETA = "OpsPulse/picking";
const BUSQUEDA = 'from:abraham.prado@adecco.com subject:"DATA PICKING FAP" has:attachment newer_than:3d -label:OpsPulse-picking';

function procesarPicking() {
  const label = GmailApp.getUserLabelByName(ETIQUETA) || GmailApp.createLabel(ETIQUETA);
  const hilos = GmailApp.search(BUSQUEDA, 0, 20).reverse(); // del más antiguo al más nuevo
  for (const hilo of hilos) {
    let ok = true;
    for (const m of hilo.getMessages()) {
      for (const adj of m.getAttachments()) {
        const archivos = /\.zip$/i.test(adj.getName()) ? Utilities.unzip(adj.copyBlob().setContentType("application/zip")) : [adj];
        for (const f of archivos) {
          if (!/\.csv$/i.test(f.getName())) continue;
          // Se envía comprimido (gzip): el CSV del día supera los 4.5 MB que acepta la app
          const gz = Utilities.gzip(Utilities.newBlob(f.getDataAsString("UTF-8"), "text/csv"));
          const r = UrlFetchApp.fetch(APP_URL, { method: "post", contentType: "application/octet-stream", payload: gz.getBytes(), headers: { "x-token": TOKEN, "x-formato": "gzip" }, muteHttpExceptions: true });
          console.log(m.getDate(), f.getName(), r.getResponseCode(), r.getContentText());
          if (r.getResponseCode() !== 200) ok = false;
        }
      }
    }
    if (ok) hilo.addLabel(label);
  }
}

function instalar() {
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("procesarPicking").timeBased().everyMinutes(15).create();
  procesarPicking();
}
