(() => {
  "use strict";
  const page = document.querySelector("main[data-app-id]");
  if (!page) return;

  const appId = page.dataset.appId;
  const pt = document.documentElement.lang === "pt-PT";
  const t = (en, ptText) => pt ? ptText : en;
  const status = document.querySelector("[data-app-status]");
  const download = document.querySelector("[data-app-download]");
  const version = document.querySelector("[data-app-version]");
  const android = document.querySelector("[data-app-android]");
  const versionCard = document.querySelector("[data-version-fact]");
  const androidCard = document.querySelector("[data-android-fact]");

  function setStatus(message, available = false) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-available", available);
  }

  function safeDirectApk(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) return "";
    try {
      const url = new URL(rawUrl.trim());
      const host = url.hostname.toLowerCase();
      const path = url.pathname.toLowerCase();
      const ownDomain = host === "nexaurenstory.com" || host === "www.nexaurenstory.com";
      const githubRelease = host === "github.com"
        && url.pathname.split("/").filter(Boolean)[0]?.toLowerCase() === "nexauren1"
        && path.includes("/releases/download/");
      const firebaseStorage = host === "firebasestorage.googleapis.com"
        || host.endsWith(".firebasestorage.app")
        || host.endsWith(".appspot.com");
      const blockedStore = host === "apkpure.com" || host.endsWith(".apkpure.com");
      if (url.protocol !== "https:" || blockedStore || !(ownDomain || githubRelease || firebaseStorage)) return "";
      if (!path.endsWith(".apk")) return "";
      return url.href;
    } catch {
      return "";
    }
  }

  const releaseDefaults = {
    "image-tools": {
      version: "1.22.0",
      android: "Android 10+",
      url: "https://github.com/nexauren1/Image-Tools/releases/download/v1.22.0/image-tools-universal-release.apk"
    }
  };

  async function loadPublishedApp() {
    const fallback = releaseDefaults[appId];
    if (fallback) {
      const directApk = safeDirectApk(fallback.url);
      if (version) version.textContent = fallback.version;
      if (android) android.textContent = fallback.android;
      if (versionCard) versionCard.hidden = false;
      if (androidCard) androidCard.hidden = false;
      if (download && directApk) {
        download.href = directApk;
        download.classList.add("is-visible");
        download.hidden = false;
        download.setAttribute("rel", "nofollow noopener noreferrer");
        download.setAttribute("aria-label", t("Download Image Tools APK version 1.22.0", "Descarregar o APK do Image Tools versão 1.22.0"));
      }
      setStatus(t("Official download available", "Download oficial disponível"), Boolean(directApk));
      return;
    }

    try {
      const versionNumber = "13.4.0";
      const base = "https://www.gstatic.com/firebasejs/" + versionNumber + "/";
      const [appModule, firestore] = await Promise.all([
        import(base + "firebase-app.js"),
        import(base + "firebase-firestore.js")
      ]);
      const firebaseApp = appModule.initializeApp({
        apiKey: "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
        authDomain: "nexaurenstory.com",
        projectId: "nexauren-story-e8327",
        storageBucket: "nexauren-story-e8327.firebasestorage.app",
        messagingSenderId: "311732324848",
        appId: "1:311732324848:web:3f8e90385d7381f8df3535",
        measurementId: "G-9026ZTZKZ7"
      });
      const db = firestore.getFirestore(firebaseApp);
      const snapshot = await firestore.getDoc(firestore.doc(db, "storeApps", appId));
      if (!snapshot.exists()) {
        setStatus(t("Preparing for publication in the Nexauren Store", "Em preparação para publicação na Nexauren Store"));
        return;
      }

      const data = snapshot.data();
      const directApk = data.status === "published" ? safeDirectApk(data.downloadUrl) : "";
      if (typeof data.latestVersion === "string" && data.latestVersion.trim() && version) {
        version.textContent = data.latestVersion.trim();
        if (versionCard) versionCard.hidden = false;
      }
      if (typeof data.minimumAndroid === "string" && data.minimumAndroid.trim() && data.minimumAndroid !== "Android" && android) {
        android.textContent = data.minimumAndroid.trim();
        if (androidCard) androidCard.hidden = false;
      }

      if (!directApk) {
        setStatus(t("Preparing for publication in the Nexauren Store", "Em preparação para publicação na Nexauren Store"));
        return;
      }

      if (download) {
        download.href = directApk;
        download.classList.add("is-visible");
        download.hidden = false;
        download.setAttribute("rel", "nofollow noopener noreferrer");
        download.setAttribute("aria-label", t("Download APK directly from Nexauren", "Descarregar APK diretamente da Nexauren"));
      }
      setStatus(t("Available in the official Nexauren Store", "Disponível na Nexauren Store oficial"), true);
    } catch {
      setStatus(t("Store availability could not be checked. Visit the Nexauren Store for the latest status.", "Não foi possível verificar a disponibilidade. Visita a Nexauren Store para consultar o estado atualizado."));
    }
  }

  void loadPublishedApp();
})();