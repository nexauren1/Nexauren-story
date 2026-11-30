import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore, collection, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const root=document.querySelector("[data-store-catalog]");
if(root){
 const pt=document.documentElement.lang.toLowerCase().startsWith("pt");
 const t=(en,ptText)=>pt?ptText:en;
 const route=pt?"/pt/apps/":"/apps/";
 const config={apiKey:"AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",authDomain:"nexauren-story-e8327.firebaseapp.com",projectId:"nexauren-story-e8327",storageBucket:"nexauren-story-e8327.firebasestorage.app",messagingSenderId:"311732324848",appId:"1:311732324848:web:3f8e90385d7381f8df3535"};
 const seeds=[
  {id:"image-tools",slug:"image-tools",name:"Image Tools: Edit & Resize",summary:"Edit, resize, crop, compress and convert images on Android.",summaryPt:"Edita, redimensiona, recorta, comprime e converte imagens no Android.",description:"A practical image editing toolkit for Android.",packageId:"com.nexauren.imagetools",category:"Image & productivity",iconText:"IT",latestVersion:"1.21.0",minimumAndroid:"Android 10+",sortOrder:1,featured:true},
  {id:"pdf-max",slug:"pdf-max",name:"PDF Max: PDF Editor, Reader & Converter",summary:"Read, organise, edit, compress and convert PDF documents.",summaryPt:"Lê, organiza, edita, comprime e converte documentos PDF.",description:"PDF tools for reading, editing and organising documents.",packageId:"com.nexauren.pdfmax",category:"Documents",iconText:"PDF",sortOrder:2,featured:true},
  {id:"qr-studio",slug:"qr-studio",name:"QR Studio",summary:"Create, customise, scan and organise QR Codes and barcodes.",summaryPt:"Cria, personaliza, lê e organiza QR Codes e códigos de barras.",description:"Create, customise and scan QR codes and barcodes.",packageId:"com.nexauren.qr_studio",category:"Productivity",iconText:"QR",sortOrder:3,featured:true},
  {id:"archiver",slug:"archiver",name:"Archiver",summary:"Manage and organise compressed files on Android.",summaryPt:"Gere e organiza ficheiros compactados no Android.",description:"Manage compressed files and keep documents organised.",packageId:"com.nexauren.archiver",category:"Files",iconText:"AR",sortOrder:4,featured:false},
  {id:"music-player",slug:"music-player",name:"Music Player",summary:"Listen to and organise audio files stored on your device.",summaryPt:"Ouve e organiza ficheiros de áudio guardados no dispositivo.",description:"Listen to and organise audio stored on your Android device.",packageId:"com.nexauren.musicplayer2",category:"Audio",iconText:"MP",sortOrder:5,featured:false}
 ];
 function safeApk(raw){
  if(typeof raw!=="string"||!raw.trim())return "";
  try{
   const url=new URL(raw.trim()),host=url.hostname.toLowerCase(),path=url.pathname.toLowerCase();
   const own=host==="nexaurenstory.com"||host==="www.nexaurenstory.com";
   const github=host==="github.com"&&url.pathname.split("/").filter(Boolean)[0]?.toLowerCase()==="nexauren1"&&path.includes("/releases/download/");
   const firebase=host==="firebasestorage.googleapis.com"||host.endsWith(".firebasestorage.app")||host.endsWith(".appspot.com");
   if(url.protocol!=="https:"||(!own&&!github&&!firebase)||host==="apkpure.com"||host.endsWith(".apkpure.com")||!path.endsWith(".apk"))return "";
   return url.href;
  }catch{return "";}
 }
 function normalize(id,value){
  const seed=seeds.find(item=>item.id===id)||{};
  return {
   id,slug:String(value.slug||seed.slug||id),name:String(value.name||seed.name||"Nexauren app"),
   summary:String(value.shortDescription||value.summary||seed.summary||""),
   summaryPt:String(value.shortDescriptionPt||value.summaryPt||seed.summaryPt||value.shortDescription||value.summary||seed.summary||""),
   description:String(value.description||seed.description||""),packageId:String(value.packageId||seed.packageId||""),
   category:String(value.category||seed.category||"Android"),iconText:String(value.iconText||seed.iconText||"N"),
   iconUrl:String(value.iconUrl||""),latestVersion:String(value.latestVersion||seed.latestVersion||""),
   minimumAndroid:String(value.minimumAndroid||seed.minimumAndroid||"Android"),
   downloadUrl:String(value.downloadUrl||""),sortOrder:Number(value.sortOrder??seed.sortOrder??99),
   featured:Boolean(value.featured??seed.featured??false),status:String(value.status||"published")
  };
 }
 function card(app){
  const url=safeApk(app.downloadUrl),href=route+app.slug+"/",available=!!url;
  const icon=app.iconUrl?'<img class="store-app-icon" src="'+app.iconUrl.replace(/"/g,"%22")+'" alt="" loading="lazy">':'<span class="app-code">'+app.iconText+'</span>';
  const summary=pt?app.summaryPt:app.summary;
  return '<article class="app-list-card store-app-card'+(app.featured?" is-featured":"")+'">'+icon+'<div class="store-app-copy"><b>'+escapeHtml(app.name)+'</b><small>'+escapeHtml(summary)+'</small><span class="store-app-state'+(available?" is-available":"")+'">'+(available?t("Available in Nexauren Store","Disponível na Nexauren Store"):t("Preparing for publication","Em preparação para publicação"))+'</span><div class="store-app-meta">'+(app.latestVersion?'<small>'+t("Version ","Versão ")+escapeHtml(app.latestVersion)+'</small>':"")+(app.minimumAndroid&&app.minimumAndroid!=="Android"?'<small>'+escapeHtml(app.minimumAndroid)+'</small>':"")+'</div><a class="store-app-detail" href="'+href+'">'+t("View app details","Ver detalhes da aplicação")+' ↗</a><div class="store-app-actions"><button type="button" class="favorite-button" data-favorite data-favorite-id="app-'+escapeHtml(app.id)+'" data-favorite-kind="app" data-favorite-title="'+escapeHtml(app.name)+'" data-favorite-href="'+href+'" aria-pressed="false">☆ <span>'+t("Save to favourites","Guardar nos favoritos")+'</span></button>'+(available?'<a class="store-app-download" href="'+url+'" rel="nofollow noopener noreferrer" download>'+t("Download APK","Descarregar APK")+' ↓</a>':'<span class="store-app-coming">'+t("Coming soon","Em breve")+'</span>')+'</div></div></article>';
 }
 function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function render(apps,live){
  const sorted=[...apps].sort((a,b)=>Number(b.featured)-Number(a.featured)||a.sortOrder-b.sortOrder||a.name.localeCompare(b.name));
  const available=sorted.filter(a=>safeApk(a.downloadUrl)).length;
  root.innerHTML='<div class="store-catalog-summary"><span><b>'+String(sorted.length).padStart(2,"0")+'</b> '+t("apps in the catalogue","aplicações no catálogo")+'</span><span><b>'+String(available).padStart(2,"0")+'</b> '+t("with direct APK","com APK directo")+'</span><span class="store-live-state"><i></i>'+ (live?t("Live catalogue synced","Catálogo sincronizado"):t("Nexauren catalogue","Catálogo Nexauren"))+'</span></div><div class="store-filter-row" data-store-filters></div><div class="app-list-grid store-app-grid">'+sorted.map(card).join("")+'</div>';
  const categories=[...new Set(sorted.map(a=>a.category))].sort();
  const filters=root.querySelector("[data-store-filters]");
  const all=t("All apps","Todas");
  filters.innerHTML=[all,...categories].map((name,i)=>'<button type="button" class="filter-chip'+(i===0?" is-active":"")+'" data-store-filter="'+escapeHtml(name)+'" aria-pressed="'+(i===0)+'">'+escapeHtml(name)+'</button>').join("");
  filters.addEventListener("click",event=>{
   const button=event.target.closest("[data-store-filter]");if(!button)return;
   filters.querySelectorAll("button").forEach(item=>{const active=item===button;item.classList.toggle("is-active",active);item.setAttribute("aria-pressed",String(active));});
   root.querySelectorAll(".store-app-card").forEach(element=>{const item=sorted.find(app=>element.querySelector("[data-favorite-id]")?.dataset.favoriteId==="app-"+app.id);element.hidden=button.dataset.storeFilter!==all&&item?.category!==button.dataset.storeFilter;});
  });
 }
 render(seeds,false);
 fetch("/api/v1/store/apps",{headers:{accept:"application/json"}}).then(response=>response.ok?response.json():[]).then(items=>{if(Array.isArray(items)&&items.length)render(items.map(item=>normalize(item.id,item)),true);}).catch(()=>{});
 try{
  const app=getApps().length?getApp():initializeApp(config),db=getFirestore(app);
  const published=query(collection(db,"storeApps"),where("status","==","published"));
  onSnapshot(published,snapshot=>{
   if(snapshot.empty){render(seeds,false);return;}
   const items=snapshot.docs.map(doc=>normalize(doc.id,doc.data()));
   render(items,true);
   document.dispatchEvent(new Event("nexauren:store-rendered"));
  },()=>render(seeds,false));
 }catch{render(seeds,false);}
}