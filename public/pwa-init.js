(function () {
  try {
    var isMobileViewport = window.innerWidth <= 1024;
    var hasPwaSource =
      typeof URLSearchParams !== "undefined" &&
      new URLSearchParams(window.location.search).get("source") === "pwa";
    if (hasPwaSource && isMobileViewport) {
      try {
        window.sessionStorage.setItem("rla_pwa_session", "1");
      } catch (_) {}
    }
    var hasPwaSession = false;
    try {
      hasPwaSession =
        window.sessionStorage.getItem("rla_pwa_session") === "1" &&
        isMobileViewport;
    } catch (_) {}
    var isStandalone =
      (window.matchMedia &&
        (window.matchMedia("(display-mode: standalone)").matches ||
          window.matchMedia("(display-mode: fullscreen)").matches ||
          window.matchMedia("(display-mode: minimal-ui)").matches)) ||
      window.navigator.standalone === true ||
      document.referrer.indexOf("android-app://") === 0 ||
      hasPwaSession;
    if (isStandalone) {
      document.documentElement.setAttribute("data-pwa-standalone", "true");
    }
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      window.__rlaDeferredInstallPrompt = e;
    });
  } catch (_) {}
})();
