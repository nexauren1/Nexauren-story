(() => {
  "use strict";
  const grid=document.querySelector("[data-home-tools]");
  if(!grid)return;
  const pt=document.documentElement.lang==="pt-PT";
  const enNames={"image-resizer":"Image compressor & resizer","pdf-compressor":"Compress PDF","pdf-merger":"Merge PDFs","pdf-splitter":"Extract PDF pages","qr-code-generator":"QR Code Generator","qr-code-scanner":"QR Code Scanner","wifi-qr-code-generator":"Wi-Fi QR Code Generator","text-toolbox":"Text Toolbox","json-formatter":"JSON Formatter","password-generator":"Password Generator"};
  const enDescriptions={"image-resizer":"Resize and compress JPG, PNG and WebP images.","pdf-compressor":"Reduce PDF size with adjustable image quality and resolution.","pdf-merger":"Combine multiple PDF documents into one file.","pdf-splitter":"Extract selected pages and ranges from a PDF.","qr-code-generator":"Create QR codes for websites, text, Wi-Fi, contacts and more.","qr-code-scanner":"Scan QR codes with your camera or an image.","wifi-qr-code-generator":"Share wireless network access with a scannable QR code.","text-toolbox":"Count, clean and organise text in one place.","json-formatter":"Format and inspect JSON data.","password-generator":"Generate random passwords for your accounts and projects."};
  const enCategories={image:"Image",pdf:"PDF",qr:"QR Codes",text:"Text",audio:"Audio",converters:"Converters",generators:"Generators",calculators:"Calculators",developer:"Developer",colors:"Color tools",dates:"Date & time"};
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const fail=()=>{grid.innerHTML='<div class="nr-home-tools-loading">'+(pt?"Não foi possível carregar as ferramentas essenciais.":"Could not load the essential tools.")+' <a href="'+(pt?"/pt/tools/":"/tools/")+'">'+(pt?"Ver catálogo":"Browse catalogue")+' ↗</a></div>';};
  fetch("/data/activeTools.json",{cache:"no-store"}).then(response=>{if(!response.ok)throw new Error("Catalogue unavailable");return response.json();}).then(catalog=>{
    const all=Array.isArray(catalog.tools)?catalog.tools:[];
    const categories=Array.isArray(catalog.categories)?catalog.categories:[];
    const items=all.filter(tool=>Number.isInteger(Number(tool.priority))&&Number(tool.priority)>0).sort((a,b)=>Number(a.priority)-Number(b.priority)).slice(0,10);
    if(items.length!==10||items.some((item,index)=>Number(item.priority)!==index+1))throw new Error("Top Ten list is incomplete");
    grid.innerHTML=items.map((tool,index)=>{
      const category=categories.find(entry=>entry.id===tool.category);
      const name=pt?tool.name:(enNames[tool.id]||tool.name);
      const description=pt?tool.description:(enDescriptions[tool.id]||tool.description);
      const categoryName=pt?(category?.name||"Ferramentas"):(enCategories[tool.category]||"Tools");
      const href=(pt?"/pt":"")+tool.path+"/";
      return '<a class="nr-popular-card" href="'+esc(href)+'"><span class="nr-popular-icon">'+esc(tool.icon||"✦")+'</span><span class="nr-popular-copy"><b>'+esc(name)+'</b><small>'+esc(description)+'</small><em>'+esc(categoryName)+' · '+(pt?"DESTAQUE":"FEATURED")+' #'+String(index+1).padStart(2,"0")+'</em></span><span class="nr-card-arrow" aria-hidden="true">↗</span></a>';
    }).join("");
  }).catch(error=>{console.warn("Nexauren top tools unavailable",error);fail();});
})();