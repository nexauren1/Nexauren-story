import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  getRedirectResult,
  signInWithRedirect
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
  authDomain: "nexaurenstory.com",
  projectId: "nexauren-story-e8327",
  storageBucket: "nexauren-story-e8327.firebasestorage.app",
  messagingSenderId: "311732324848",
  appId: "1:311732324848:web:3f8e90385d7381f8df3535"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const button = document.querySelector("#google-button");
const statusBox = document.querySelector("#status");
const params = new URLSearchParams(window.location.search);
const state = params.get("state") || sessionStorage.getItem("nexauren_admin_oauth_state");

function showStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
}

function setBusy(busy) {
  button.disabled = busy;
  button.textContent = busy ? "A aguardar a Google…" : "Continuar com Google";
}

if (params.get("state")) {
  sessionStorage.setItem("nexauren_admin_oauth_state", params.get("state"));
}

async function finishRedirect() {
  const result = await getRedirectResult(auth);
  if (!result) {
    showStatus("A autenticação está pronta. Continua com a tua conta Google.");
    return;
  }

  const callbackState = sessionStorage.getItem("nexauren_admin_oauth_state");
  if (!callbackState) throw new Error("A validação desta sessão expirou. Volta à aplicação e tenta novamente.");

  const credential = GoogleAuthProvider.credentialFromResult(result);
  const googleIdToken = credential?.idToken;
  if (!googleIdToken) throw new Error("A Google não devolveu uma credencial válida. Tenta novamente.");

  sessionStorage.removeItem("nexauren_admin_oauth_state");
  showStatus("Identidade confirmada. A regressar à aplicação…");
  const callback = new URL("nexauren-discover-admin://auth");
  callback.searchParams.set("state", callbackState);
  callback.searchParams.set("google_id_token", googleIdToken);
  window.location.replace(callback.toString());
}

button.addEventListener("click", async () => {
  if (!state) {
    showStatus("A sessão não contém uma validação válida. Fecha esta página e inicia o acesso pela aplicação.", true);
    return;
  }
  setBusy(true);
  showStatus("A abrir a autenticação oficial da Google…");
  try {
    await signInWithRedirect(auth, provider);
  } catch (error) {
    setBusy(false);
    showStatus("Não foi possível iniciar sessão. Verifica a ligação à Internet e tenta novamente. (" + (error?.code || "erro") + ")", true);
  }
});

finishRedirect().catch(error => {
  setBusy(false);
  showStatus(error?.message || "Não foi possível concluir a autenticação. Tenta novamente.", true);
});
