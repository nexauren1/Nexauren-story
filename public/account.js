import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, setPersistence, browserLocalPersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, GoogleAuthProvider,
  sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, getDocs, collection, query,
  orderBy, limit, addDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const config={
 apiKey:"AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
 authDomain:"nexauren-story-e8327.firebaseapp.com",
 projectId:"nexauren-story-e8327",
 storageBucket:"nexauren-story-e8327.firebasestorage.app",
 messagingSenderId:"311732324848",
 appId:"1:311732324848:web:3f8e90385d7381f8df3535"
};
const app=getApps().length?getApp():initializeApp(config);
const auth=getAuth(app);
const db=getFirestore(app);
const root=document.querySelector("#account-root");
const pt=document.documentElement.lang.toLowerCase().startsWith("pt");
let currentUser=null;
let favorites=[];
let activity=[];
let authMessage="";
let isBusy=false;
const t=(en,ptText)=>pt?ptText:en;
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=value=>value?.toDate?value.toDate().toLocaleDateString(pt?"pt-PT":"en-GB",{day:"2-digit",month:"short",year:"numeric"}):"";

function readableError(error){
 const code=error?.code||"";
 const messages={
 "auth/email-already-in-use":t("This email already has an account. Sign in instead.","Este e-mail já tem uma conta. Experimenta iniciar sessão."),
 "auth/invalid-credential":t("The email or password is incorrect.","O e-mail ou a palavra-passe estão incorrectos."),
 "auth/invalid-email":t("Enter a valid email address.","Introduz um endereço de e-mail válido."),
 "auth/weak-password":t("Use a password with at least 6 characters.","Usa uma palavra-passe com pelo menos 6 caracteres."),
 "auth/user-disabled":t("This account has been disabled.","Esta conta foi desactivada."),
 "auth/too-many-requests":t("Too many attempts. Try again later.","Demasiadas tentativas. Tenta novamente mais tarde."),
 "auth/popup-closed-by-user":t("The Google sign-in window was closed.","A janela de sessão Google foi fechada."),
 "auth/popup-blocked":t("The browser blocked the sign-in window.","O navegador bloqueou a janela de sessão."),
 "auth/unauthorized-domain":t("This domain is not authorised in Firebase Authentication.","Este domínio ainda não está autorizado no Firebase Authentication."),
 "auth/operation-not-allowed":t("This sign-in method is not enabled in Firebase.","Este método de autenticação ainda não está activo no Firebase."),
 "auth/network-request-failed":t("Connection failed. Check your internet connection.","Falha de ligação. Verifica a Internet.")
 };
 if(code==="auth/unauthorized-domain")return messages[code]+" "+location.hostname;
 return messages[code]||t("The request could not be completed. Try again.","Não foi possível concluir o pedido. Tenta novamente.");
}
function setMessage(message){authMessage=message;const node=root?.querySelector("[data-auth-message]");if(node){node.textContent=message;node.hidden=!message;}}
async function ensureProfile(user){
 const ref=doc(db,"users",user.uid),snap=await getDoc(ref);
 await setDoc(ref,{
  uid:user.uid,email:user.email||"",displayName:user.displayName||user.email?.split("@")[0]||"User",
  photoURL:user.photoURL||null,providerIds:user.providerData.map(p=>p.providerId),
  createdAt:snap.exists()?snap.data().createdAt||serverTimestamp():serverTimestamp(),
  lastLoginAt:serverTimestamp(),updatedAt:serverTimestamp()
 },{merge:true});
}
async function loadAccountData(user){
 const favoritesRef=collection(db,"users",user.uid,"favorites"),historyRef=collection(db,"users",user.uid,"toolHistory");
 const [favSnap,historySnap]=await Promise.all([
  getDocs(query(favoritesRef,orderBy("savedAt","desc"),limit(30))),
  getDocs(query(historyRef,orderBy("usedAt","desc"),limit(10)))
 ]);
 favorites=favSnap.docs.map(s=>({id:s.id,...s.data()}));
 activity=historySnap.docs.map(s=>({id:s.id,...s.data()}));
 updateFavoriteButtons();
}
function updateFavoriteButtons(){
 document.querySelectorAll("[data-favorite]").forEach(button=>{
  const id=button.dataset.favoriteId;
  const saved=favorites.some(x=>x.id===id);
  button.setAttribute("aria-pressed",String(saved));
  const span=button.querySelector("span");
  if(span)span.textContent=saved?t("Saved","Guardado"):t("Save to favourites","Guardar nos favoritos");
  if(!span)button.textContent=saved?"★":"☆";
 });
}
async function toggleFavorite(button){
 const id=button.dataset.favoriteId;
 if(!id)return;
 if(!currentUser){
  setMessage(t("Sign in to sync favourites across your devices.","Inicia sessão para sincronizar os favoritos entre dispositivos."));
  location.href="/account/";
  return;
 }
 const ref=doc(db,"users",currentUser.uid,"favorites",id);
 const existing=favorites.some(x=>x.id===id);
 if(existing)await deleteDoc(ref);
 else await setDoc(ref,{
  id,title:button.dataset.favoriteTitle||id,kind:button.dataset.favoriteKind||"tool",
  href:button.dataset.favoriteHref||location.pathname,savedAt:serverTimestamp()
 });
 await loadAccountData(currentUser);
}
async function recordActivity(item){
 if(!currentUser)return;
 try{
  await addDoc(collection(db,"users",currentUser.uid,"toolHistory"),{
   id:item.id||"page",title:item.title||"Nexauren",kind:item.kind||"section",
   href:item.href||location.pathname,usedAt:serverTimestamp()
  });
 }catch(error){console.warn("Could not synchronise activity:",error);}
}
window.NexaurenAccount={recordActivity};

function renderSignedOut(){
 if(!root)return;
 root.innerHTML='<section class="auth-card"><span class="eyebrow">NEXAUREN ID</span><h2>'+t("Welcome back.","Bem-vindo de volta.")+'</h2><p>'+t("Sign in to save favourites and synchronise your activity.","Inicia sessão para guardar favoritos e sincronizar a tua actividade.")+'</p><div class="auth-tabs"><button type="button" class="active" data-mode="login">'+t("Sign in","Iniciar sessão")+'</button><button type="button" data-mode="register">'+t("Create account","Criar conta")+'</button></div><button class="google-button" type="button" data-google>'+t("Continue with Google","Continuar com Google")+'</button><form data-auth-form><label>'+t("Email address","Endereço de e-mail")+'<input name="email" type="email" autocomplete="email" required placeholder="name@example.com"></label><label>'+t("Password","Palavra-passe")+'<input name="password" type="password" minlength="6" required autocomplete="current-password" placeholder="'+t("At least 6 characters","Mínimo de 6 caracteres")+'"></label><button type="submit" data-submit>'+t("Sign in","Iniciar sessão")+'</button><button type="button" class="text-button" data-reset>'+t("Forgot password?","Esqueceste a palavra-passe?")+'</button></form><p class="auth-message" data-auth-message '+(authMessage?"":"hidden")+'>'+escapeHtml(authMessage)+'</p><p class="auth-footnote">'+t("Your session is managed by Firebase Authentication.","A tua sessão é gerida pelo Firebase Authentication.")+'</p></section>';
 let mode="login";
 const form=root.querySelector("[data-auth-form]");
 const modeButtons=[...root.querySelectorAll("[data-mode]")];
 modeButtons.forEach(button=>button.addEventListener("click",()=>{
  mode=button.dataset.mode;modeButtons.forEach(x=>x.classList.toggle("active",x===button));
  form.querySelector("[data-submit]").textContent=mode==="register"?t("Create my account","Criar a minha conta"):t("Sign in","Iniciar sessão");
  form.querySelector('[name="password"]').autocomplete=mode==="register"?"new-password":"current-password";
  setMessage("");
 }));
 form.addEventListener("submit",async event=>{
  event.preventDefault();if(isBusy)return;isBusy=true;
  const email=form.elements.email.value.trim(),password=form.elements.password.value;
  form.querySelector("[data-submit]").disabled=true;
  try{
   await setPersistence(auth,browserLocalPersistence);
   if(mode==="register")await createUserWithEmailAndPassword(auth,email,password);
   else await signInWithEmailAndPassword(auth,email,password);
   setMessage(t("Signed in successfully.","Sessão iniciada com sucesso."));
  }catch(error){setMessage(readableError(error));}
  finally{isBusy=false;form.querySelector("[data-submit]").disabled=false;}
 });
 root.querySelector("[data-google]").addEventListener("click",async()=>{
  if(isBusy)return;isBusy=true;const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});
  try{await setPersistence(auth,browserLocalPersistence);if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent))await signInWithRedirect(auth,provider);else await signInWithPopup(auth,provider);}
  catch(error){setMessage(readableError(error));isBusy=false;}
 });
 root.querySelector("[data-reset]").addEventListener("click",async()=>{
  const email=form.elements.email.value.trim();if(!email){setMessage(t("Enter your email address first.","Escreve primeiro o teu endereço de e-mail."));return;}
  try{await sendPasswordResetEmail(auth,email);setMessage(t("A password reset link has been sent.","Enviámos um link para recuperar a palavra-passe."));}
  catch(error){setMessage(readableError(error));}
 });
}
function renderSignedIn(){
 if(!root||!currentUser)return;
 const name=currentUser.displayName||currentUser.email?.split("@")[0]||t("User","Utilizador");
 const list=(items,kind)=>items.length?'<ul class="account-list">'+items.map(item=>'<li><span class="app-code">'+(kind==="favourites"?"☆":"◷")+'</span><span><a href="'+escapeHtml(item.href||"/")+'">'+escapeHtml(item.title||item.id)+'</a><small>'+escapeHtml(dateLabel(kind==="favourites"?item.savedAt:item.usedAt))+'</small></span></li>').join("")+'</ul>':'<div class="empty-copy">'+(kind==="favourites"?t("Your saved favourites will appear here.","Os teus favoritos guardados aparecerão aqui."):t("Your recent activity will appear here.","A tua actividade recente aparecerá aqui."))+'</div>';
 root.innerHTML='<div class="account-welcome"><span class="avatar">'+escapeHtml(name.charAt(0).toUpperCase())+'</span><div><span class="eyebrow">'+t("ACCOUNT CONNECTED","CONTA LIGADA")+'</span><h2>'+escapeHtml(name)+'</h2><p>'+escapeHtml(currentUser.email||"Google account")+'</p></div><button class="signout" data-signout>'+t("Sign out","Terminar sessão")+'</button></div><div class="account-grid"><section class="account-card"><span class="eyebrow">'+t("YOUR SPACE","O TEU ESPAÇO")+'</span><h2>'+t("Favourites","Favoritos")+' · '+favorites.length+'</h2>'+list(favorites,"favourites")+'</section><section class="account-card"><span class="eyebrow">'+t("YOUR JOURNEY","O TEU PERCURSO")+'</span><h2>'+t("Recent activity","Actividade recente")+'</h2>'+list(activity,"activity")+'</section></div><p class="auth-message" data-auth-message '+(authMessage?"":"hidden")+'>'+escapeHtml(authMessage)+'</p><p class="auth-footnote">'+t("Your favourites and activity are stored in your Firebase account and can be accessed on other devices.","Os favoritos e a actividade ficam associados à tua conta Firebase e podem ser consultados noutros dispositivos.")+'</p>';
 root.querySelector("[data-signout]").addEventListener("click",()=>signOut(auth).catch(error=>setMessage(readableError(error))));
}
document.addEventListener("click",event=>{
 const button=event.target instanceof Element?event.target.closest("[data-favorite]"):null;
 if(!button)return;
 event.preventDefault();toggleFavorite(button).catch(error=>{console.error(error);setMessage(readableError(error));});
});
document.addEventListener("nexauren:store-rendered",updateFavoriteButtons);
onAuthStateChanged(auth,async user=>{
 currentUser=user;
 if(!root){if(user&&document.querySelector("[data-favorite]")){ensureProfile(user).catch(()=>{});loadAccountData(user).catch(()=>{});}return;}
 if(!user){favorites=[];activity=[];renderSignedOut();updateFavoriteButtons();return;}
 root.innerHTML='<div class="loading-card"><span class="spinner"></span><b>'+t("Loading your account…","A carregar a tua conta…")+'</b><p>'+t("Synchronising saved information.","A sincronizar os teus dados.")+'</p></div>';
 try{await ensureProfile(user);await loadAccountData(user);renderSignedIn();}
 catch(error){authMessage=t("Your session is active, but account data could not be loaded. Check your Firestore rules and connection.","A sessão está activa, mas não foi possível carregar os dados. Verifica a ligação e as regras do Firestore.");renderSignedIn();}
});
