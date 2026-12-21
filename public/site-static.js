(() => {
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
document.addEventListener("click",event=>{
 const target=event.target;
 if(!(target instanceof Element))return;
 const toggle=target.closest("[data-menu-toggle],[data-static-menu-toggle]");
 if(toggle){
  const menu=$("[data-mobile-menu],[data-static-mobile-menu]");
  const open=menu?.classList.toggle("is-open")??false;
  toggle.setAttribute("aria-expanded",String(open));
  return;
 }
 if(target.closest("[data-mobile-menu] a,[data-static-mobile-nav] a,[data-static-mobile-menu] a")){
  $("[data-mobile-menu],[data-static-mobile-menu]")?.classList.remove("is-open");
  $("[data-menu-toggle],[data-static-menu-toggle]")?.setAttribute("aria-expanded","false");
 }
});
function normalizeLocalePath(pathname){
 let value=String(pathname||"/");
 value=value.replace(/^\/(?:pt|es|fr|de)(?=\/|$)/,"")||"/";
 return value.startsWith("/")?value:"/"+value;
}
$$("[data-language-switch]").forEach(select=>{
 select.addEventListener("change",()=>{
  const locale=select.value;
  if(!["en","pt","es","fr","de"].includes(locale))return;
  const localPath=normalizeLocalePath(location.pathname);
  const prefix=locale==="en"?"":"/"+locale;
  const destination=localPath==="/"
   ?(locale==="en"?"/":locale==="pt"?"/pt/":prefix+"/tools/")
   :prefix+localPath;
  location.assign(destination+location.search+location.hash);
 });
});
const input=$("[data-directory-search]");
if(input){
 const cards=$$(".catalog-groups [data-directory-tool]"),groups=$$("[data-directory-group]"),discovery=$$("[data-catalog-discovery]"),count=$("[data-directory-count]"),empty=$("[data-directory-empty]"),clear=$("[data-directory-clear]"),reset=$("[data-directory-reset]");
 const one=input.dataset.countOne||"tool",many=input.dataset.countMany||"tools";
 input.value=new URLSearchParams(location.search).get("q")||"";
 const norm=value=>String(value||"").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
 const initialOpen=new Map(groups.map(group=>[group,group.open]));
 function update(){
  const terms=norm(input.value).split(" ").filter(Boolean);
  let visible=0;
  cards.forEach(card=>{
   const text=norm((card.dataset.searchValues||"")+" "+card.textContent);
   const show=terms.every(term=>text.includes(term));
   card.hidden=!show;
   if(show)visible++;
  });
  groups.forEach(group=>{
   const children=$$("[data-directory-tool]",group);
   const matches=children.filter(card=>!card.hidden).length;
   group.hidden=matches===0;
   if(terms.length)group.open=matches>0;
   else group.open=initialOpen.get(group)??false;
  });
  discovery.forEach(section=>section.hidden=terms.length>0);
  if(count)count.textContent=visible+" "+(visible===1?one:many);
  if(empty)empty.hidden=visible!==0;
  if(clear)clear.hidden=!input.value;
 }
 input.addEventListener("input",update);
 clear?.addEventListener("click",()=>{input.value="";input.focus();update();});
 $$("[data-directory-suggestion]").forEach(button=>button.addEventListener("click",()=>{
  input.value=button.dataset.directorySuggestion||"";
  update();input.focus();
 }));
 reset?.addEventListener("click",()=>{input.value="";update();input.focus();});
 document.addEventListener("keydown",event=>{
  const el=event.target;
  const typing=el instanceof HTMLElement&&(el.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(el.tagName));
  if(event.key==="/"&&!typing&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();input.focus();}
  if(event.key==="Escape"&&el===input){input.value="";update();}
 });
 update();
}
})();