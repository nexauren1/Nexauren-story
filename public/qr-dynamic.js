(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const statusNode = $("[data-status]");
  const setStatus = (message, state = "info") => {
    statusNode.textContent = message;
    statusNode.dataset.state = state;
    statusNode.setAttribute("role", state === "error" ? "alert" : "status");
  };
  const config = {
    apiKey: "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
    authDomain: "nexauren-story-e8327.firebaseapp.com",
    projectId: "nexauren-story-e8327",
    storageBucket: "nexauren-story-e8327.firebasestorage.app",
    messagingSenderId: "311732324848",
    appId: "1:311732324848:web:3f8e90385d7381f8df3535",
    measurementId: "G-9026ZTZKZ7"
  };
  const scriptVersion = "13.3.0";
  const firebaseBase = "https://www.gstatic.com/firebasejs/" + scriptVersion + "/";
  const login = $("[data-google-login]");
  const logout = $("[data-google-logout]");
  const accountPanel = $("[data-account-panel]");
  const signedOut = $("[data-signed-out]");
  const signedIn = $("[data-signed-in]");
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

  function copy(value) {
    return navigator.clipboard.writeText(value);
  }

  function downloadPng() {
    if (!lastPng) return setStatus("Create a dynamic QR code first.", "error");
    const link = document.createElement("a");
    link.href = lastPng;
    link.download = "nexauren-dynamic-qr.png";
    link.click();
  }

  async function createPreview(shortUrl) {
    if (!window.QRCode) throw new Error("The QR generator could not be loaded. Refresh and try again.");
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
    createButton.textContent = "Create dynamic QR code";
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
      image.alt = "QR code preview";
      try {
        image.src = await window.QRCode.toDataURL(location.origin + "/r/" + item.id, {
          errorCorrectionLevel: "H", margin: 2, width: 180
        });
      } catch {
        image.removeAttribute("src");
      }
      const copy = document.createElement("div");
      const heading = document.createElement("h3");
      heading.textContent = item.name || "Untitled dynamic QR";
      const target = document.createElement("p");
      target.textContent = item.targetUrl || "";
      const short = document.createElement("p");
      short.textContent = location.origin + "/r/" + item.id;
      const state = document.createElement("p");
      state.textContent = item.status === "active" ? "Active" : "Disabled";
      copy.append(heading, target, short, state);
      const actions = document.createElement("div");
      actions.className = "nxq-list-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Edit destination";
      edit.addEventListener("click", () => {
        currentDocId = item.id;
        editId.value = item.id;
        nameInput.value = item.name || "";
        targetInput.value = item.targetUrl || "";
        createButton.textContent = "Save destination";
        cancelEdit.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      const copyLink = document.createElement("button");
      copyLink.type = "button";
      copyLink.textContent = "Copy short link";
      copyLink.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(location.origin + "/r/" + item.id); setStatus("Short link copied.", "success"); }
        catch { setStatus("The link could not be copied.", "error"); }
      });
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = item.status === "active" ? "Disable" : "Enable";
      toggle.addEventListener("click", async () => {
        try {
          await firebase.updateDoc(firebase.doc(firebase.db, "dynamicQrCodes", item.id), {
            status: item.status === "active" ? "disabled" : "active",
            updatedAt: firebase.serverTimestamp()
          });
          await refreshList();
          setStatus(item.status === "active" ? "The short link is disabled." : "The short link is active again.", "success");
        } catch (error) {
          setStatus("Could not update this link. Check your account and Firestore rules.", "error");
        }
      });
      const download = document.createElement("button");
      download.type = "button";
      download.textContent = "Download QR";
      download.addEventListener("click", () => {
        const anchor = document.createElement("a");
        anchor.href = image.src;
        anchor.download = "nexauren-dynamic-qr-" + item.id + ".png";
        anchor.click();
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
      const app = appModule.initializeApp(config);
      const auth = authModule.getAuth(app);
      const db = storeModule.getFirestore(app);
      firebase = { ...authModule, ...storeModule, auth, db, app };
      await authModule.getRedirectResult(auth).catch(() => null);
      authModule.onAuthStateChanged(auth, async (user) => {
        currentUser = user;
        signedOut.hidden = Boolean(user);
        signedIn.hidden = !user;
        accountPanel.hidden = !user;
        userName.textContent = user?.displayName || user?.email || "";
        if (user) {
          try { await refreshList(); }
          catch { setStatus("Could not load saved QR codes. Check Firestore access rules.", "error"); }
        } else {
          list.replaceChildren();
          listEmpty.hidden = true;
        }
      });
      login.addEventListener("click", async () => {
        login.disabled = true;
        try {
          const provider = new authModule.GoogleAuthProvider();
          await authModule.signInWithPopup(auth, provider);
        } catch (error) {
          if (error?.code === "auth/popup-blocked" || error?.code === "auth/popup-closed-by-user") {
            try { await authModule.signInWithRedirect(auth, new authModule.GoogleAuthProvider()); }
            catch { setStatus("Google sign-in could not start. Open the account page and check the authorised domain.", "error"); }
          } else {
            setStatus("Google sign-in failed. Check that this domain is authorised in Firebase Authentication.", "error");
          }
        } finally { login.disabled = false; }
      });
      logout.addEventListener("click", async () => {
        try { await authModule.signOut(auth); resetForm(); setStatus("Signed out.", "success"); }
        catch { setStatus("Could not sign out.", "error"); }
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!currentUser) return setStatus("Sign in with your Google account to save a dynamic QR code.", "error");
        const name = nameInput.value.trim().slice(0, 100) || "My dynamic QR";
        const targetUrl = safeTarget(targetInput.value);
        if (!targetUrl) return setStatus("Enter a valid http:// or https:// destination URL.", "error");
        createButton.disabled = true;
        setStatus(currentDocId ? "Updating the destination…" : "Saving your dynamic QR code…", "busy");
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
          setStatus(currentDocId ? "Dynamic QR code saved. Its destination can be edited later." : "Dynamic QR code saved.", "success");
          createButton.textContent = "Save destination";
          cancelEdit.hidden = false;
        } catch (error) {
          setStatus("Could not save this QR code. Check your Firestore rules and account permissions.", "error");
        } finally { createButton.disabled = false; }
      });
      cancelEdit.addEventListener("click", resetForm);
      $("[data-copy-short-link]").addEventListener("click", async () => {
        const value = $("[data-dynamic-short-url]").textContent;
        try { await navigator.clipboard.writeText(value); setStatus("Short link copied.", "success"); }
        catch { setStatus("Could not copy the short link.", "error"); }
      });
      $("[data-download-dynamic]")?.addEventListener("click", downloadPng);
    } catch (error) {
      signedOut.hidden = false;
      setStatus("The dynamic QR service could not load. Check the connection and reload the page.", "error");
    }
  }

  if (window.QRCode) void start();
  else setStatus("The QR generator is loading. Refresh if it does not appear.", "busy");
})();