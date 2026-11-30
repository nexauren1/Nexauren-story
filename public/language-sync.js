(() => {
"use strict";
const path=location.pathname.replace(/\/+$/,"")||"/";
const portuguese=document.documentElement.lang.toLowerCase().startsWith("pt")||path==="/pt"||path.startsWith("/pt/");
try{localStorage.setItem("nexauren:portal-language",portuguese?"pt":"en");}catch{}
const appSlugs=["image-tools","pdf-max","qr-studio","archiver","music-player"];
function ptRoute(pathname){
 if(pathname==="/")return "/pt/";
 if(pathname==="/tools"||pathname==="/tools/")return "/pt/tools/";
 if(pathname.startsWith("/tools/"))return "/pt"+pathname.replace(/\/+$/,"")+"/";
 if(pathname==="/apps"||pathname==="/apps/")return "/pt/apps/";
 if(pathname.startsWith("/apps/")){const slug=pathname.split("/").filter(Boolean)[1];if(appSlugs.includes(slug))return "/pt/apps/"+slug+"/";}
 if(["/about","/contact","/privacy","/terms","/account"].includes(pathname.replace(/\/+$/,"")))return "/pt"+pathname.replace(/\/+$/,"")+"/";
 return null;
}
document.addEventListener("click",event=>{
 const anchor=event.target instanceof Element?event.target.closest("a"):null;
 if(!anchor||anchor.target||anchor.hasAttribute("download"))return;
 const hreflang=(anchor.getAttribute("hreflang")||"").toLowerCase();
 if(hreflang==="en"||hreflang==="pt-pt"||hreflang==="pt"){
  try{localStorage.setItem("nexauren:portal-language",hreflang.startsWith("pt")?"pt":"en");}catch{}
  return;
 }
 if(!portuguese)return;
 let url;try{url=new URL(anchor.href,location.href);}catch{return;}
 if(url.origin!==location.origin||url.pathname.startsWith("/pt/"))return;
 const next=ptRoute(url.pathname);
 if(next)anchor.href=next+url.search+url.hash;
},true);
})();