// Installation de l'application (PWA) : bouton « Installer » sur Android/ordinateur,
// explication pas à pas sur iPhone (Safari n'a pas de bouton automatique).
(function () {
  "use strict";
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  const box = document.getElementById("install");
  const btn = document.getElementById("install-btn");
  const help = document.getElementById("install-help");
  const installed =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (installed) return;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferred = null;

  function show(msg) { help.textContent = msg; help.hidden = false; }

  window.addEventListener("beforeinstallprompt", (ev) => {
    ev.preventDefault();
    deferred = ev;
    box.hidden = false;
  });
  window.addEventListener("appinstalled", () => { box.hidden = true; });

  // Sur iPhone, ou si le navigateur ne propose pas l'installation automatique,
  // on montre quand même le bouton avec la marche à suivre.
  setTimeout(() => { if (!deferred) box.hidden = false; }, isIOS ? 0 : 2500);

  btn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => null);
      deferred = null;
      return;
    }
    if (isIOS) show("Sur iPhone : touchez le bouton Partager (carré avec une flèche) en bas de Safari, puis « Sur l'écran d'accueil ».");
    else show("Ouvrez le menu du navigateur (⋮ en haut à droite) puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».");
  });
})();
