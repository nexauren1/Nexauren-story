import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, setPersistence, getIdToken,
  indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, linkWithPopup, linkWithRedirect,
  getRedirectResult, GoogleAuthProvider, sendPasswordResetEmail, sendEmailVerification, reload, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, getDocs, collection, query,
  orderBy, limit, addDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
  authDomain: "nexaurenstory.com",
  projectId: "nexauren-story-e8327",
  storageBucket: "nexauren-story-e8327.firebasestorage.app",
  messagingSenderId: "311732324848",
  appId: "1:311732324848:web:3f8e90385d7381f8df3535"
};

const app = getApps().length ? getApp() : initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const root = document.querySelector("#account-root");
const pt = document.documentElement.lang.toLowerCase().startsWith("pt");

let currentUser = null;
let favorites = [];
let activity = [];
let authMessage = "";
let authMessageIsError = false;
let isBusy = false;
let authRevision = 0;
let persistenceMode = "starting";

const t = (en, ptText) => pt ? ptText : en;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const dateLabel = value => value?.toDate
  ? value.toDate().toLocaleDateString(pt ? "pt-PT" : "en-GB", { day: "2-digit", month: "short", year: "numeric" })
  : "";

function readableError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use": t("This email already has an account. Sign in instead.", "Este e-mail já tem uma conta. Inicia sessão."),
    "auth/invalid-credential": t("The email or password is incorrect.", "O e-mail ou a palavra-passe estão incorrectos."),
    "auth/account-exists-with-different-credential": t(
      "This Google email already has a password account. Sign in with that email and password, then connect Google from your account.",
      "Este e-mail Google já tem uma conta com palavra-passe. Inicia sessão com esse e-mail e palavra-passe e depois associa o Google na tua conta."
    ),
    "auth/credential-already-in-use": t(
      "This Google account is already linked to another Nexauren account. Sign in with that account to use its saved data.",
      "Esta conta Google já está associada a outra conta Nexauren. Inicia sessão nessa conta para usar os dados guardados."
    ),
    "auth/invalid-email": t("Enter a valid email address.", "Introduz um endereço de e-mail válido."),
    "auth/weak-password": t("Use a password with at least 6 characters.", "Usa uma palavra-passe com pelo menos 6 caracteres."),
    "auth/user-disabled": t("This account has been disabled.", "Esta conta foi desactivada."),
    "auth/too-many-requests": t("Too many attempts. Try again later.", "Demasiadas tentativas. Tenta novamente mais tarde."),
    "auth/popup-closed-by-user": t("The Google sign-in window was closed.", "A janela de sessão Google foi fechada."),
    "auth/popup-blocked": t("The browser blocked the sign-in window. Allow pop-ups or use email sign-in.", "O navegador bloqueou a janela Google. Permite pop-ups ou usa o e-mail."),
    "auth/unauthorized-domain": t("This domain is not authorised in Firebase Authentication.", "Este domínio não está autorizado no Firebase Authentication."),
    "auth/operation-not-allowed": t("This sign-in method is not enabled in Firebase.", "Este método de autenticação não está activo no Firebase."),
    "auth/network-request-failed": t("Connection failed. Check your internet connection.", "Falha de ligação. Verifica a Internet."),
    "auth/web-storage-unsupported": t("This browser cannot complete secure Google sign-in. Open Nexauren in Chrome or another supported browser.", "Este navegador não consegue concluir o acesso seguro com Google. Abre a Nexauren no Chrome ou noutro navegador compatível."),
    "auth/cancelled-popup-request": t("Another sign-in window is already open. Close it and try again.", "Já existe outra janela de acesso aberta. Fecha-a e tenta novamente."),
    "auth/auth-domain-config-required": t("Google sign-in is not configured correctly for this site. Check Firebase Authentication settings.", "O acesso Google não está configurado correctamente para este site. Verifica as definições do Firebase Authentication."),
    "auth/invalid-api-key": t("Firebase rejected the site API key. Check the project configuration.", "O Firebase rejeitou a chave API do site. Verifica a configuração do projecto."),
    "permission-denied": t("Your session is active, but Firestore rules denied access to account data.", "A sessão está activa, mas as regras do Firestore bloquearam o acesso aos dados da conta."),
    "unavailable": t("Your session is active, but the data service is temporarily unavailable.", "A sessão está activa, mas o serviço de dados está temporariamente indisponível."),
    "failed-precondition": t("Your session is active, but Firestore needs configuration before it can load this data.", "A sessão está activa, mas o Firestore precisa de configuração para carregar estes dados.")
  };
  if (code === "auth/unauthorized-domain") return messages[code] + " " + location.hostname;
  return messages[code] || t(
    "The request could not be completed. Check your connection and try again.",
    "Não foi possível concluir o pedido. Verifica a ligação e tenta novamente."
  ) + (code ? " (" + code + ")" : "");
}

function setMessage(message, isError = false) {
  authMessage = message;
  authMessageIsError = isError;
  const node = root?.querySelector("[data-auth-message]");
  if (node) {
    node.textContent = message;
    node.hidden = !message;
    node.classList.toggle("is-error", isError);
    node.classList.toggle("is-success", !isError && Boolean(message));
  }
}

const persistenceReady = (async () => {
  const choices = [
    ["indexeddb", indexedDBLocalPersistence],
    ["local", browserLocalPersistence],
    ["session", browserSessionPersistence]
  ];
  let lastError = null;

  for (const [mode, persistence] of choices) {
    try {
      await setPersistence(auth, persistence);
      persistenceMode = mode;
      return mode;
    } catch (error) {
      lastError = error;
      console.warn("Nexauren Auth persistence fallback:", mode, error);
    }
  }

  persistenceMode = "memory";
  console.error("Nexauren Auth could not enable durable persistence:", lastError);
  return persistenceMode;
})();

async function ensureProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  const previous = snap.exists() ? snap.data() : {};

  await setDoc(ref, {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || user.email?.split("@")[0] || "User",
    photoURL: user.photoURL || null,
    providerIds: user.providerData.map(provider => provider.providerId),
    createdAt: previous.createdAt || serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function loadAccountData(user) {
  const favoritesRef = collection(db, "users", user.uid, "favorites");
  const historyRef = collection(db, "users", user.uid, "toolHistory");
  const [favSnap, historySnap] = await Promise.all([
    getDocs(query(favoritesRef, orderBy("savedAt", "desc"), limit(30))),
    getDocs(query(historyRef, orderBy("usedAt", "desc"), limit(10)))
  ]);

  favorites = favSnap.docs.map(snapshot => ({ id: snapshot.id, ...snapshot.data() }));
  activity = historySnap.docs.map(snapshot => ({ id: snapshot.id, ...snapshot.data() }));
  updateFavoriteButtons();
}

function updateFavoriteButtons() {
  document.querySelectorAll("[data-favorite]").forEach(button => {
    const id = button.dataset.favoriteId;
    const saved = favorites.some(item => item.id === id);
    button.setAttribute("aria-pressed", String(saved));
    const span = button.querySelector("span");
    if (span) span.textContent = saved ? t("Saved", "Guardado") : t("Save to favourites", "Guardar nos favoritos");
    else button.textContent = saved ? "★" : "☆";
  });
}

async function toggleFavorite(button) {
  const id = button.dataset.favoriteId;
  if (!id) return;

  if (!currentUser || (currentUser.providerData.some(provider => provider.providerId === "password") && !currentUser.emailVerified)) {
    setMessage(t(
      "Sign in to synchronise favourites across your devices.",
      "Inicia sessão para sincronizar os favoritos entre dispositivos."
    ));
    location.href = pt ? "/pt/account/" : "/account/";
    return;
  }

  const ref = doc(db, "users", currentUser.uid, "favorites", id);
  const existing = favorites.some(item => item.id === id);

  if (existing) {
    await deleteDoc(ref);
  } else {
    await setDoc(ref, {
      id,
      title: button.dataset.favoriteTitle || id,
      kind: button.dataset.favoriteKind || "tool",
      href: button.dataset.favoriteHref || location.pathname,
      savedAt: serverTimestamp()
    });
  }

  await loadAccountData(currentUser);
}

async function recordActivity(item) {
  if (!currentUser || (currentUser.providerData.some(provider => provider.providerId === "password") && !currentUser.emailVerified)) return;
  try {
    await addDoc(collection(db, "users", currentUser.uid, "toolHistory"), {
      id: item.id || "page",
      title: item.title || "Nexauren",
      kind: item.kind || "section",
      href: item.href || location.pathname,
      usedAt: serverTimestamp()
    });
  } catch (error) {
    console.warn("Could not synchronise activity:", error);
  }
}

window.NexaurenAccount = {
  recordActivity,
  isSignedIn: () => Boolean(auth.currentUser && (!auth.currentUser.providerData.some(provider => provider.providerId === "password") || auth.currentUser.emailVerified))
};

function messageMarkup() {
  return '<p class="auth-message' + (authMessageIsError ? ' is-error' : ' is-success') +
    '" data-auth-message role="' + (authMessageIsError ? "alert" : "status") + '"' +
    (authMessage ? "" : " hidden") + '>' + escapeHtml(authMessage) + '</p>';
}

function renderSignedOut() {
  if (!root) return;

  root.innerHTML =
    '<div class="auth-layout">' +
      '<section class="auth-showcase">' +
        '<div class="auth-brandline"><img src="/nexauren-symbol.svg" alt=""><span>NEXAUREN <i>ID</i></span></div>' +
        '<span class="auth-kicker">' + t("YOUR PERSONAL SPACE", "O TEU ESPAÇO PESSOAL") + '</span>' +
        '<h1>' + t("Your digital world, in one place.", "O teu mundo digital, num só lugar.") + '</h1>' +
        '<p>' + t(
          "Keep your favourites and recent activity connected to your account, wherever you use Nexauren.",
          "Mantém os teus favoritos e a tua actividade ligados à tua conta, em qualquer dispositivo onde uses a Nexauren."
        ) + '</p>' +
        '<div class="auth-benefits">' +
          '<div><span>01</span><p><b>' + t("Your favourites", "Os teus favoritos") + '</b><small>' + t("Keep useful tools close.", "Mantém as ferramentas úteis por perto.") + '</small></p></div>' +
          '<div><span>02</span><p><b>' + t("Your activity", "A tua actividade") + '</b><small>' + t("Pick up where you left off.", "Continua de onde paraste.") + '</small></p></div>' +
          '<div><span>03</span><p><b>' + t("One account", "Uma só conta") + '</b><small>' + t("Use your space across devices.", "Acede ao teu espaço em vários dispositivos.") + '</small></p></div>' +
        '</div>' +
        '<span class="auth-showcase-orbit auth-orbit-one"></span><span class="auth-showcase-orbit auth-orbit-two"></span>' +
        '<div class="auth-showcase-foot"><span></span>' + t("A more organised Nexauren experience.", "Uma experiência Nexauren mais organizada.") + '</div>' +
      '</section>' +
      '<section class="auth-card">' +
        '<div class="auth-card-top"><span class="eyebrow">NEXAUREN ID</span><span class="auth-secure"><i></i>' + t("SECURE ACCESS", "ACESSO SEGURO") + '</span></div>' +
        '<h2 data-auth-title>' + t("Welcome back.", "Bem-vindo de volta.") + '</h2>' +
        '<p class="auth-subtitle" data-auth-subtitle>' + t("Sign in to access your personal space.", "Inicia sessão para aceder ao teu espaço pessoal.") + '</p>' +
        '<div class="auth-tabs" role="tablist" aria-label="' + t("Account access", "Acesso à conta") + '">' +
          '<button type="button" class="active" data-mode="login" aria-pressed="true">' + t("Sign in", "Iniciar sessão") + '</button>' +
          '<button type="button" data-mode="register" aria-pressed="false">' + t("Create account", "Criar conta") + '</button>' +
        '</div>' +
        '<button class="google-button" type="button" data-google><span class="google-mark">G</span>' +
          t("Continue with Google", "Continuar com Google") + '</button>' +
        '<div class="auth-divider"><span>' + t("OR USE EMAIL", "OU USA O E-MAIL") + '</span></div>' +
        '<form data-auth-form>' +
          '<label>' + t("Email address", "Endereço de e-mail") +
            '<input name="email" type="email" autocomplete="email" required placeholder="name@example.com"></label>' +
          '<label>' + t("Password", "Palavra-passe") +
            '<input name="password" type="password" minlength="6" required autocomplete="current-password" placeholder="' +
              t("At least 6 characters", "Mínimo de 6 caracteres") + '"></label>' +
          '<button type="submit" class="auth-submit" data-submit>' + t("Sign in", "Iniciar sessão") + '<span>↗</span></button>' +
          '<button type="button" class="text-button" data-reset>' + t("Forgot password?", "Esqueceste a palavra-passe?") + '</button>' +
        '</form>' +
        messageMarkup() +
        '<p class="auth-footnote">' + t(
          "Your sign-in is handled securely by Firebase Authentication.",
          "A tua sessão é gerida de forma segura pelo Firebase Authentication."
        ) + '</p>' +
      '</section>' +
    '</div>';

  let mode = "login";
  const form = root.querySelector("[data-auth-form]");
  const modeButtons = [...root.querySelectorAll("[data-mode]")];
  const submitButton = form.querySelector("[data-submit]");
  const passwordInput = form.elements.password;

  modeButtons.forEach(button => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    modeButtons.forEach(item => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });

    root.querySelector("[data-auth-title]").textContent = mode === "register"
      ? t("Create your account.", "Cria a tua conta.")
      : t("Welcome back.", "Bem-vindo de volta.");
    root.querySelector("[data-auth-subtitle]").textContent = mode === "register"
      ? t("A few details and your personal space is ready.", "Preenche os dados e o teu espaço pessoal ficará pronto.")
      : t("Sign in to access your personal space.", "Inicia sessão para aceder ao teu espaço pessoal.");
    submitButton.innerHTML = (mode === "register"
      ? t("Create my account", "Criar a minha conta")
      : t("Sign in", "Iniciar sessão")) + '<span>↗</span>';
    passwordInput.autocomplete = mode === "register" ? "new-password" : "current-password";
    setMessage("");
  }));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (isBusy) return;

    isBusy = true;
    submitButton.disabled = true;
    submitButton.textContent = t("Connecting…", "A ligar…");

    const email = form.elements.email.value.trim();
    const password = passwordInput.value;

    try {
      await persistenceReady;
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(credential.user);
        authMessage = t("Confirmation email sent. Open the link before using account features.", "E-mail de confirmação enviado. Abre o link antes de utilizar as funções da conta.");
        authMessageIsError = false;
        renderVerificationRequired(credential.user);
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        await reload(credential.user);
        if (credential.user.providerData.some(provider => provider.providerId === "password") && !credential.user.emailVerified) {
          authMessage = t("This email address is not verified yet. Confirm it to unlock your account.", "Este endereço ainda não foi confirmado. Confirma-o para desbloquear a tua conta.");
          authMessageIsError = false;
          renderVerificationRequired(credential.user);
        } else {
          setMessage(t("Session confirmed. Loading your account…", "Sessão confirmada. A carregar a tua conta…"));
        }
      }
    } catch (error) {
      setMessage(readableError(error), true);
    } finally {
      isBusy = false;
      if (submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.innerHTML = (mode === "register"
          ? t("Create my account", "Criar a minha conta")
          : t("Sign in", "Iniciar sessão")) + '<span>↗</span>';
      }
    }
  });

  root.querySelector("[data-google]").addEventListener("click", async event => {
    if (isBusy) return;
    isBusy = true;
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = t("Connecting to Google…", "A ligar ao Google…");

    try {
      await persistenceReady;
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        await signInWithRedirect(auth, provider);
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (error) {
      setMessage(readableError(error), true);
      isBusy = false;
      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = '<span class="google-mark">G</span>' + t("Continue with Google", "Continuar com Google");
      }
    }
  });

  root.querySelector("[data-reset]").addEventListener("click", async () => {
    const email = form.elements.email.value.trim();
    if (!email) {
      setMessage(t("Enter your email address first.", "Escreve primeiro o teu endereço de e-mail."), true);
      form.elements.email.focus();
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage(t("A password reset link has been sent.", "Foi enviado um link para recuperar a palavra-passe."));
    } catch (error) {
      setMessage(readableError(error), true);
    }
  });
}

function renderVerificationRequired(user) {
  if (!root || !user) return;
  root.innerHTML =
    '<section class="verification-card">' +
      '<span class="verification-icon">✉</span>' +
      '<span class="eyebrow">' + t("ONE LAST STEP", "SÓ FALTA UM PASSO") + '</span>' +
      '<h2>' + t("Verify your email address.", "Confirma o teu endereço de e-mail.") + '</h2>' +
      '<p>' + t("We sent a confirmation link to", "Enviámos um link de confirmação para") + ' <b>' + escapeHtml(user.email || "") + '</b>. ' +
        t("Open that message and follow the link. Account features stay locked until the address is verified.", "Abre a mensagem e segue o link. As funções da conta ficam bloqueadas até o endereço ser confirmado.") + '</p>' +
      '<div class="verification-actions">' +
        '<button type="button" class="auth-submit" data-verification-check>' + t("I have verified my email", "Já confirmei o meu e-mail") + ' ↗</button>' +
        '<button type="button" class="verification-resend" data-verification-resend>' + t("Resend confirmation email", "Reenviar e-mail de confirmação") + '</button>' +
        '<button type="button" class="text-button" data-verification-signout>' + t("Use another account", "Utilizar outra conta") + '</button>' +
      '</div>' +
      '<p class="auth-message" data-auth-message role="status"' + (authMessage ? "" : " hidden") + '>' + escapeHtml(authMessage) + '</p>' +
      '<p class="auth-footnote">' + t("Check your spam or junk folder too. Google sign-in accounts do not need this extra step.", "Verifica também a pasta de spam ou lixo. As contas ligadas ao Google não precisam deste passo adicional.") + '</p>' +
    '</section>';

  root.querySelector("[data-verification-resend]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = t("Sending…", "A enviar…");
    try {
      await sendEmailVerification(user);
      setMessage(t("A new confirmation link has been sent. Check your inbox and spam folder.", "Foi enviado um novo link de confirmação. Verifica a caixa de entrada e o spam."));
    } catch (error) {
      setMessage(readableError(error), true);
    } finally {
      button.disabled = false;
      button.textContent = t("Resend confirmation email", "Reenviar e-mail de confirmação");
    }
  });

  root.querySelector("[data-verification-check]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = t("Checking…", "A verificar…");
    try {
      await reload(user);
      if (user.emailVerified) {
        await getIdToken(user, true);
        authMessage = t("Email verified. Your account is ready.", "E-mail confirmado. A tua conta está pronta.");
        authMessageIsError = false;
        await handleAuthState(user);
      } else {
        setMessage(t("The address is not verified yet. Open the link in your email, then check again.", "O endereço ainda não foi confirmado. Abre o link recebido por e-mail e verifica novamente."));
      }
    } catch (error) {
      setMessage(readableError(error), true);
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.textContent = t("I have verified my email", "Já confirmei o meu e-mail");
      }
    }
  });

  root.querySelector("[data-verification-signout]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await signOut(auth);
      authMessage = "";
      authMessageIsError = false;
    } catch (error) {
      setMessage(readableError(error), true);
      button.disabled = false;
    }
  });
}

function renderSignedIn() {
  if (!root || !currentUser) return;

  const name = currentUser.displayName || currentUser.email?.split("@")[0] || t("User", "Utilizador");
  const googleLinked = currentUser.providerData.some(provider => provider.providerId === "google.com");
  const list = (items, kind) => items.length
    ? '<ul class="account-list">' + items.map(item =>
        '<li><span class="app-code">' + (kind === "favourites" ? "☆" : "◷") + '</span><span>' +
          '<a href="' + escapeHtml(item.href || "/") + '">' + escapeHtml(item.title || item.id) + '</a>' +
          '<small>' + escapeHtml(dateLabel(kind === "favourites" ? item.savedAt : item.usedAt)) + '</small>' +
        '</span></li>'
      ).join("") + '</ul>'
    : '<div class="empty-copy">' + (kind === "favourites"
        ? t("Your saved favourites will appear here.", "Os teus favoritos guardados aparecerão aqui.")
        : t("Your recent activity will appear here.", "A tua actividade recente aparecerá aqui.")) + '</div>';

  const persistenceNote = persistenceMode === "session"
    ? t("This browser supports session-only sign-in. Your session may end when the browser is closed.", "Este navegador só permite guardar a sessão temporariamente. A sessão pode terminar quando fechares o navegador.")
    : persistenceMode === "memory"
      ? t("This browser could not save the session. Keep this tab open and check browser storage settings.", "Este navegador não conseguiu guardar a sessão. Mantém este separador aberto e verifica as permissões de armazenamento.")
      : "";

  root.innerHTML =
    '<div class="account-connected">' +
      '<div class="account-welcome"><span class="avatar">' + escapeHtml(name.charAt(0).toUpperCase()) + '</span>' +
        '<div><span class="eyebrow">' + t("ACCOUNT CONNECTED", "CONTA LIGADA") + '</span>' +
          '<h2>' + escapeHtml(name) + '</h2><p>' + escapeHtml(currentUser.email || "Google account") + '</p></div>' +
        '<span class="account-live"><i></i>' + t("SIGNED IN", "SESSÃO ACTIVA") + '</span>' +
        (googleLinked ? "" : '<button class="link-google" data-link-google>' + t("Connect Google", "Associar Google") + '</button>') +
        '<button class="signout" data-signout>' + t("Sign out", "Terminar sessão") + '</button>' +
      '</div>' +
      (persistenceNote ? '<p class="auth-message is-error">' + escapeHtml(persistenceNote) + '</p>' : "") +
      (authMessage ? messageMarkup() : "") +
      '<div class="account-grid">' +
        '<section class="account-card"><span class="eyebrow">' + t("YOUR SPACE", "O TEU ESPAÇO") + '</span>' +
          '<h2>' + t("Favourites", "Favoritos") + ' · ' + favorites.length + '</h2>' + list(favorites, "favourites") + '</section>' +
        '<section class="account-card"><span class="eyebrow">' + t("YOUR JOURNEY", "O TEU PERCURSO") + '</span>' +
          '<h2>' + t("Recent activity", "Actividade recente") + '</h2>' + list(activity, "activity") + '</section>' +
      '</div>' +
      '<p class="auth-footnote">' + t(
        "Your account is connected. Favourites and activity sync when the database is available.",
        "A tua conta está ligada. Os favoritos e a actividade sincronizam quando a base de dados está disponível."
      ) + '</p>' +
    '</div>';

  root.querySelector("[data-link-google]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = t("Connecting Google…", "A associar Google…");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        await linkWithRedirect(currentUser, provider);
        return;
      }
      const result = await linkWithPopup(currentUser, provider);
      currentUser = result.user;
      await ensureProfile(currentUser);
      authMessage = t("Google is now linked to this Nexauren account.", "O Google está agora associado a esta conta Nexauren.");
      authMessageIsError = false;
      renderSignedIn();
    } catch (error) {
      setMessage(readableError(error), true);
      button.disabled = false;
      button.textContent = t("Connect Google", "Associar Google");
    }
  });

  root.querySelector("[data-signout]").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = t("Signing out…", "A terminar sessão…");
    try {
      await signOut(auth);
    } catch (error) {
      setMessage(readableError(error), true);
      button.disabled = false;
      button.textContent = t("Sign out", "Terminar sessão");
    }
  });
}

async function handleAuthState(user) {
  const revision = ++authRevision;
  currentUser = user;

  if (!user) {
    favorites = [];
    activity = [];
    if (root) renderSignedOut();
    updateFavoriteButtons();
    return;
  }

  const needsEmailVerification = user.providerData.some(provider => provider.providerId === "password") && !user.emailVerified;
  if (needsEmailVerification) {
    favorites = [];
    activity = [];
    if (root) renderVerificationRequired(user);
    updateFavoriteButtons();
    return;
  }

  if (!root) {
    if (document.querySelector("[data-favorite]")) {
      ensureProfile(user).catch(error => console.warn("Could not update account profile:", error));
      loadAccountData(user).catch(error => console.warn("Could not load account data:", error));
    }
    return;
  }

  root.innerHTML =
    '<div class="loading-card account-loading"><span class="spinner"></span><b>' +
    t("Restoring your account…", "A restaurar a tua conta…") + '</b><p>' +
    t("Checking your saved session and synchronising your space.", "A confirmar a sessão guardada e a sincronizar o teu espaço.") +
    '</p></div>';

  let dataError = null;
  try {
    await ensureProfile(user);
  } catch (error) {
    dataError = error;
  }

  try {
    await loadAccountData(user);
  } catch (error) {
    dataError = dataError || error;
    favorites = [];
    activity = [];
  }

  if (revision !== authRevision || auth.currentUser?.uid !== user.uid) return;

  if (dataError) {
    authMessage = readableError(dataError);
    authMessageIsError = true;
  } else if (persistenceMode === "session") {
    authMessage = t(
      "Your account is connected, but this browser only supports temporary session storage.",
      "A tua conta está ligada, mas este navegador só suporta armazenamento temporário da sessão."
    );
    authMessageIsError = false;
  } else if (persistenceMode === "memory") {
    authMessage = t(
      "Your account is connected, but this browser could not save the session between visits.",
      "A tua conta está ligada, mas este navegador não conseguiu guardar a sessão entre visitas."
    );
    authMessageIsError = true;
  } else {
    authMessage = "";
    authMessageIsError = false;
  }

  renderSignedIn();
}

async function startAuthentication() {
  await persistenceReady;

  try {
    await getRedirectResult(auth);
  } catch (error) {
    authMessage = readableError(error);
    authMessageIsError = true;
  }

  onAuthStateChanged(auth, handleAuthState, error => {
    console.error("Firebase Auth state listener failed:", error);
    currentUser = null;
    authMessage = readableError(error);
    authMessageIsError = true;
    if (root) renderSignedOut();
  });
}

document.addEventListener("click", event => {
  const button = event.target instanceof Element ? event.target.closest("[data-favorite]") : null;
  if (!button) return;
  event.preventDefault();
  toggleFavorite(button).catch(error => {
    console.error("Could not update favourite:", error);
    setMessage(readableError(error), true);
  });
});

document.addEventListener("nexauren:store-rendered", updateFavoriteButtons);
startAuthentication();
