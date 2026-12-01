(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const pt = document.documentElement.lang === "pt-PT";
  const t = (english, portuguese) => pt ? portuguese : english;
  const statusNode = $("[data-status]");
  const setStatus = (message, state = "info") => {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.dataset.state = state;
    statusNode.setAttribute("role", state === "error" ? "alert" : "status");
  };

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch {
        // Fall back to a temporary text field when the Clipboard API is unavailable.
      }
    }
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    field.style.left = "-9999px";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Copy is unavailable in this browser.");
  }
  const config = {
    apiKey: "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
    authDomain: "nexaurenstory.com",
    projectId: "nexauren-story-e8327",
    storageBucket: "nexauren-story-e8327.firebasestorage.app",
    messagingSenderId: "311732324848",
    appId: "1:311732324848:web:3f8e90385d7381f8df3535",
    measurementId: "G-9026ZTZKZ7"
  };
  const scriptVersion = "13.4.0";
  const firebaseBase = "https://www.gstatic.com/firebasejs/" + scriptVersion + "/";

  let qrEnginePromise = null;
  async function ensureQrEngine() {
    if (window.QRCode) return window.QRCode;
    if (!qrEnginePromise) {
      qrEnginePromise = (async () => {
        const sources = [
          "/vendor/qrcode.min.js",
          "https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js",
          "https://unpkg.com/qrcode@1.5.1/build/qrcode.min.js"
        ];
        let lastError = null;
        for (const source of sources) {
          try {
            await new Promise((resolve, reject) => {
              const script = document.createElement("script");
              script.src = source;
              script.async = true;
              script.onload = resolve;
              script.onerror = () => reject(new Error("Could not load the QR engine."));
              document.head.append(script);
            });
            if (window.QRCode) return window.QRCode;
          } catch (error) {
            lastError = error;
          }
        }
        throw lastError || new Error(t("The QR engine is unavailable.","O motor QR não está disponível."));
      })().catch(error => {
        qrEnginePromise = null;
        throw error;
      });
    }
    return qrEnginePromise;
  }

  function authError(error) {
    const code = error?.code || "";
    const messages = {
      "auth/unauthorized-domain": t(
        "This website address is not authorised in Firebase Authentication. Add nexaurenstory.com and www.nexaurenstory.com under Authentication → Settings → Authorized domains.",
        "Este endereço não está autorizado no Firebase Authentication. Adiciona nexaurenstory.com e www.nexaurenstory.com em Authentication → Settings → Authorized domains."
      ),
      "auth/operation-not-allowed": t(
        "Google sign-in is not enabled in Firebase Authentication. Enable the Google provider under Sign-in method.",
        "O início de sessão Google não está activo no Firebase Authentication. Activa o fornecedor Google em Sign-in method."
      ),
      "auth/network-request-failed": t(
        "The Google connection failed. Check your internet connection and try again.",
        "A ligação ao Google falhou. Verifica a Internet e tenta novamente."
      ),
      "auth/popup-blocked": t(
        "The browser blocked the Google window. Try again or open the Nexauren account page.",
        "O navegador bloqueou a janela Google. Tenta novamente ou abre a página da conta Nexauren."
      ),
      "auth/popup-closed-by-user": t(
        "The Google sign-in window was closed before completion.",
        "A janela de sessão Google foi fechada antes de terminar."
      ),
      "auth/account-exists-with-different-credential": t(
        "This Google email already has a password account. Sign in to Nexauren ID with that email and password, then connect Google from your account page.",
        "Este e-mail Google já tem uma conta com palavra-passe. Inicia sessão no Nexauren ID com esse e-mail e palavra-passe e associa o Google na página da conta."
      ),
      "auth/credential-already-in-use": t(
        "This Google account is already linked to another Nexauren account. Sign in with that account to access its saved data.",
        "Esta conta Google já está associada a outra conta Nexauren. Inicia sessão nessa conta para aceder aos dados guardados."
      ),
      "permission-denied": t(
        "Google sign-in succeeded, but Firestore denied access to your saved QR codes. The published Firestore rules may be outdated.",
        "A sessão Google foi iniciada, mas o Firestore bloqueou o acesso aos teus QR Codes. As regras publicadas do Firestore podem estar desactualizadas."
      )
    };
    const message = messages[code] || t(
      "The request failed. Check Firebase Authentication, Firestore access and your connection.",
      "O pedido falhou. Verifica o Firebase Authentication, o acesso ao Firestore e a ligação."
    );
    return message + (code ? " [" + code + "]" : "");
  }

  const login = $("[data-google-login]");
  const logout = $("[data-google-logout]");
  const accountPanels = [...document.querySelectorAll("[data-account-panel]")];
  const signedOut = $("[data-signed-out]");
  const userName = $("[data-user-name]");
  const form = $("[data-dynamic-form]");
  const nameInput = $("#dynamic-name");
  const targetInput = $("#dynamic-target");
  const createButton = $("[data-save-dynamic]");
  const qrPreview = $("[data-dynamic-preview]");
  const list = $("[data-dynamic-list]");
  const listEmpty = $("[data-dynamic-empty]");
  const editId = $("[data-editing-id]");
  const cancelEdit = $("[data-cancel-edit]");
  let firebase = null;
  let currentUser = null;
  let currentDocId = "";
  let lastPng = "";

  function safeTarget(value) {
    try {
      const url = new URL(value.trim());
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(",", 2);
    if (parts.length !== 2 || !parts[0].startsWith("data:")) {
      throw new Error("The generated image is not a valid data URL.");
    }
    const mime = (parts[0].match(/^data:([^;]+)/) || [])[1] || "application/octet-stream";
    const binary = parts[0].includes(";base64") ? atob(parts[1]) : decodeURIComponent(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: mime });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    document.body.append(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 30000);
  }

  function downloadDataUrl(dataUrl, filename) {
    if (!dataUrl) {
      setStatus(t("The QR image is not ready to download.","A imagem QR ainda não está pronta para descarregar."), "error");
      return;
    }
    try {
      downloadBlob(dataUrlToBlob(dataUrl), filename);
    } catch {
      setStatus(t("The QR image could not be exported. Generate it again and retry.","Não foi possível exportar a imagem QR. Gera-a novamente e tenta outra vez."), "error");
    }
  }

  function downloadPng() {
    if (!lastPng) return setStatus(t("Create a dynamic QR code first.","Gera primeiro um QR Code dinâmico."), "error");
    downloadDataUrl(lastPng, "nexauren-dynamic-qr.png");
  }

  async function createPreview(shortUrl) {
    await ensureQrEngine();
    lastPng = await window.QRCode.toDataURL(shortUrl, {
      errorCorrectionLevel: "H",
      margin: 3,
      width: 1024,
      color: { dark: "#101B35", light: "#FFFFFF" }
    });
    const image = $("[data-qr-image]", qrPreview);
    image.src = lastPng;
    image.classList.add("is-ready");
    $("[data-qr-placeholder]", qrPreview).hidden = true;
    $("[data-dynamic-short-url]").textContent = shortUrl;
    $("[data-dynamic-result]").hidden = false;
  }

  function resetForm() {
    currentDocId = "";
    editId.value = "";
    form.reset();
    createButton.textContent = t("Create dynamic QR code","Criar QR Code dinâmico");
    cancelEdit.hidden = true;
  }

  async function refreshList() {
    if (!firebase || !currentUser) return;
    list.replaceChildren();
    listEmpty.hidden = false;
    const q = firebase.query(
      firebase.collection(firebase.db, "dynamicQrCodes"),
      firebase.where("ownerUid", "==", currentUser.uid),
      firebase.limit(50)
    );
    const snapshot = await firebase.getDocs(q);
    const docs = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => {
        const first = a.updatedAt?.toMillis?.() || 0;
        const second = b.updatedAt?.toMillis?.() || 0;
        return second - first;
      });
    listEmpty.hidden = docs.length > 0;
    for (const item of docs) {
      const card = document.createElement("article");
      card.className = "nxq-list-card";
      const image = document.createElement("img");
      image.alt = t("QR code preview","Pré-visualização do QR Code");
      try {
        await ensureQrEngine();
        image.src = await window.QRCode.toDataURL(location.origin + "/r/" + item.id, {
          errorCorrectionLevel: "H", margin: 2, width: 180
        });
      } catch {
        image.removeAttribute("src");
      }
      const copy = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = item.name || t("Untitled dynamic QR","QR dinâmico sem título");
      const target = document.createElement("p");
      target.textContent = item.targetUrl || "";
      const short = document.createElement("p");
      short.textContent = location.origin + "/r/" + item.id;
      const state = document.createElement("p");
      state.textContent = item.status === "active" ? t("Active","Ativo") : t("Disabled","Desativado");
      copy.append(heading, target, short, state);
      const actions = document.createElement("div");
      actions.className = "nxq-list-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = t("Edit destination","Editar destino");
      edit.addEventListener("click", () => {
        currentDocId = item.id;
        editId.value = item.id;
        nameInput.value = item.name || "";
        targetInput.value = item.targetUrl || "";
        createButton.textContent = t("Save destination","Guardar destino");
        cancelEdit.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      const copyLink = document.createElement("button");
      copyLink.type = "button";
      copyLink.textContent = t("Copy short link","Copiar ligação curta");
      copyLink.addEventListener("click", async () => {
        try { await copyText(location.origin + "/r/" + item.id); setStatus(t("Short link copied.","Ligação curta copiada."), "success"); }
        catch { setStatus(t("The link could not be copied.","Não foi possível copiar a ligação."), "error"); }
      });
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = item.status === "active" ? t("Disable","Desativar") : t("Enable","Ativar");
      toggle.addEventListener("click", async () => {
        try {
          await firebase.updateDoc(firebase.doc(firebase.db, "dynamicQrCodes", item.id), {
            status: item.status === "active" ? "disabled" : "active",
            updatedAt: firebase.serverTimestamp()
          });
          await refreshList();
          setStatus(item.status === "active" ? t("The short link is disabled.","A ligação curta foi desativada.") : t("The short link is active again.","A ligação curta está ativa novamente."), "success");
        } catch (error) {
          setStatus(t("Could not update this link. Check your account and Firestore rules.","Não foi possível atualizar a ligação. Verifica a conta e as regras do Firestore."), "error");
        }
      });
      const download = document.createElement("button");
      download.type = "button";
      download.textContent = t("Download QR","Descarregar QR");
      download.addEventListener("click", () => {
        downloadDataUrl(image.src, "nexauren-dynamic-qr-" + item.id + ".png");
      });
      actions.append(edit, copyLink, toggle, download);
      card.append(image, copy, actions);
      list.append(card);
    }
  }

  async function start() {
    try {
      const [appModule, authModule, storeModule] = await Promise.all([
        import(firebaseBase + "firebase-app.js"),
        import(firebaseBase + "firebase-auth.js"),
        import(firebaseBase + "firebase-firestore.js")
      ]);
      const app = appModule.getApps().length ? appModule.getApp() : appModule.initializeApp(config);
      const auth = authModule.getAuth(app);
      const db = storeModule.getFirestore(app);
      firebase = { ...authModule, ...storeModule, auth, db, app };

      let persistenceReady = false;
      for (const persistence of [
        authModule.indexedDBLocalPersistence,
        authModule.browserLocalPersistence,
        authModule.browserSessionPersistence
      ]) {
        try {
          await authModule.setPersistence(auth, persistence);
          persistenceReady = true;
          break;
        } catch (error) {
          console.warn("Dynamic QR Auth persistence fallback:", error);
        }
      }
      if (!persistenceReady) console.warn("Dynamic QR could not enable durable Auth persistence.");

      try {
        await authModule.getRedirectResult(auth);
      } catch (error) {
        setStatus(authError(error), "error");
      }
      authModule.onAuthStateChanged(auth, async (user) => {
        currentUser = user;
        signedOut.hidden = Boolean(user);
        accountPanels.forEach((panel) => { panel.hidden = !user; });
        userName.textContent = user?.displayName || user?.email || "";
        if (user) {
          try {
            await refreshList();
            setStatus(t(
              "Your Nexauren account is connected. Your saved QR codes are synchronised.",
              "A tua conta Nexauren está ligada. Os teus QR Codes guardados estão sincronizados."
            ), "success");
          } catch (error) {
            setStatus(authError(error), "error");
          }
        } else {
          list.replaceChildren();
          listEmpty.hidden = true;
        }
      });
      login.addEventListener("click", async () => {
        login.disabled = true;
        try {
          const provider = new authModule.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: "select_account" });
          const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
          if (isMobile) {
            await authModule.signInWithRedirect(auth, provider);
            return;
          }
          try {
            await authModule.signInWithPopup(auth, provider);
          } catch (error) {
            if (error?.code === "auth/popup-blocked") {
              await authModule.signInWithRedirect(auth, provider);
              return;
            }
            throw error;
          }
        } catch (error) {
          setStatus(authError(error), "error");
          login.disabled = false;
        }
      });
      logout.addEventListener("click", async () => {
        try { await authModule.signOut(auth); resetForm(); setStatus(t("Signed out.","Sessão terminada."), "success"); }
        catch { setStatus(t("Could not sign out.","Não foi possível terminar a sessão."), "error"); }
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!currentUser) return setStatus(t("Sign in with your Google account to save a dynamic QR code.","Inicia sessão com Google para guardar um QR Code dinâmico."), "error");
        const name = nameInput.value.trim().slice(0, 100) || t("My dynamic QR","O meu QR dinâmico");
        const targetUrl = safeTarget(targetInput.value);
        if (!targetUrl) return setStatus(t("Enter a valid http:// or https:// destination URL.","Introduz um endereço de destino válido, começado por http:// ou https://."), "error");
        createButton.disabled = true;
        setStatus(currentDocId ? t("Updating the destination…","A atualizar o destino…") : t("Saving your dynamic QR code…","A guardar o teu QR Code dinâmico…"), "busy");
        try {
          const timestamp = storeModule.serverTimestamp();
          if (currentDocId) {
            await storeModule.updateDoc(storeModule.doc(db, "dynamicQrCodes", currentDocId), {
              name, targetUrl, status: "active", updatedAt: timestamp
            });
          } else {
            const ref = await storeModule.addDoc(storeModule.collection(db, "dynamicQrCodes"), {
              ownerUid: currentUser.uid,
              name, targetUrl, status: "active",
              createdAt: timestamp, updatedAt: timestamp
            });
            currentDocId = ref.id;
            editId.value = ref.id;
          }
          const shortUrl = location.origin + "/r/" + currentDocId;
          await createPreview(shortUrl);
          await refreshList();
          setStatus(currentDocId ? t("Dynamic QR code saved. Its destination can be edited later.","QR Code dinâmico guardado. Podes editar o destino mais tarde.") : t("Dynamic QR code saved.","QR Code dinâmico guardado."), "success");
          createButton.textContent = t("Save destination","Guardar destino");
          cancelEdit.hidden = false;
        } catch (error) {
          setStatus(authError(error), "error");
        } finally { createButton.disabled = false; }
      });
      cancelEdit.addEventListener("click", resetForm);
      $("[data-copy-short-link]").addEventListener("click", async () => {
        const value = $("[data-dynamic-short-url]").textContent;
        try { await copyText(value); setStatus(t("Short link copied.","Ligação curta copiada."), "success"); }
        catch { setStatus(t("Could not copy the short link.","Não foi possível copiar a ligação curta."), "error"); }
      });
      $("[data-download-dynamic]")?.addEventListener("click", downloadPng);
    } catch (error) {
      signedOut.hidden = false;
      setStatus(t("The dynamic QR service could not load. Check the connection and reload the page.","O serviço de QR dinâmico não foi carregado. Verifica a ligação e atualiza a página."), "error");
    }
  }

  void start();
})();