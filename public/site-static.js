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
 if(target.closest("[data-mobile-menu] a,[data-static-mobile-menu] a")){
  $("[data-mobile-menu],[data-static-mobile-menu]")?.classList.remove("is-open");
  $("[data-menu-toggle],[data-static-menu-toggle]")?.setAttribute("aria-expanded","false");
 }
});
const input=$("[data-directory-search]");
if(input){
 const cards=$$("[data-directory-tool]"),filters=$$("[data-directory-filter]"),count=$("[data-directory-count]"),empty=$("[data-directory-empty]"),clear=$("[data-directory-clear]"),reset=$("[data-directory-reset]");
 const params=new URLSearchParams(location.search);
 let active=params.get("category")||"all";
 input.value=params.get("q")||"";
 const norm=v=>String(v||"").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
 function update(){
  const terms=norm(input.value).split(" ").filter(Boolean);let visible=0;
  cards.forEach(card=>{const cat=active==="all"||card.dataset.category===active;const text=norm(card.dataset.searchValues||card.textContent);const match=terms.every(term=>text.includes(term));const show=cat&&match;card.hidden=!show;if(show)visible++;});
  if(count)count.textContent=visible+" "+(document.documentElement.lang.startsWith("pt")?(visible===1?"ferramenta":"ferramentas"):(visible===1?"tool":"tools"));
  if(empty)empty.hidden=visible!==0;if(clear)clear.hidden=!input.value;
 }
 filters.forEach(button=>{
  const selected=button.dataset.directoryFilter===active;
  button.classList.toggle("is-active",selected);button.setAttribute("aria-pressed",String(selected));
  button.addEventListener("click",()=>{active=button.dataset.directoryFilter||"all";filters.forEach(item=>{const yes=item===button;item.classList.toggle("is-active",yes);item.setAttribute("aria-pressed",String(yes));});update();});
 });
 input.addEventListener("input",update);
 clear?.addEventListener("click",()=>{input.value="";input.focus();update();});
 $$("[data-directory-suggestion]").forEach(button=>button.addEventListener("click",()=>{input.value=button.dataset.directorySuggestion||"";update();input.focus();}));
 reset?.addEventListener("click",()=>{input.value="";active="all";filters.forEach(button=>{const yes=button.dataset.directoryFilter==="all";button.classList.toggle("is-active",yes);button.setAttribute("aria-pressed",String(yes));});update();input.focus();});
 document.addEventListener("keydown",event=>{const el=event.target;const typing=el instanceof HTMLElement&&(el.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(el.tagName));if(event.key==="/"&&!typing&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();input.focus();}if(event.key==="Escape"&&el===input){input.value="";update();}});
 update();
}
})();