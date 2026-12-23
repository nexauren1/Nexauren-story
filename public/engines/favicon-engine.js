const SIZES=[16,32,48,64,128,180,192,512];

const SYMBOLS={
  spark:"✦",star:"★",bolt:"ϟ",globe:"◎",heart:"♥",diamond:"◆",shield:"⬡"
};
const escapeXml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));

export function readFaviconOptions(param){
  return {
    label:String(param("a")||"N").trim().slice(0,3).toUpperCase()||"N",
    symbol:String(param("b")||"initials"),
    background:String(param("c")||"#087F52"),
    foreground:String(param("d")||"#FFFFFF"),
    shape:String(param("e")||"rounded"),
    style:String(param("f")||"gradient"),
    accent:String(param("g")||"#25C787")
  };
}

function roundedRect(ctx,x,y,w,h,r){
  const radius=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+radius,y);
  ctx.arcTo(x+w,y,x+w,y+h,radius);
  ctx.arcTo(x+w,y+h,x,y+h,radius);
  ctx.arcTo(x,y+h,x,y,radius);
  ctx.arcTo(x,y,x+w,y,radius);
  ctx.closePath();
}

export function drawFaviconPreview(canvas,options){
  if(!canvas)return;
  const size=canvas.width||192,ctx=canvas.getContext("2d");
  if(!ctx)return;
  ctx.clearRect(0,0,size,size);
  const inset=size*.035,edge=size-inset*2;
  ctx.save();
  if(options.shape==="circle"){
    ctx.beginPath();ctx.arc(size/2,size/2,edge/2,0,Math.PI*2);ctx.clip();
  }else if(options.shape==="rounded"){
    roundedRect(ctx,inset,inset,edge,edge,size*.22);ctx.clip();
  }else{
    ctx.beginPath();ctx.rect(inset,inset,edge,edge);ctx.clip();
  }
  let fill=options.background;
  if(options.style==="gradient"){
    const gradient=ctx.createLinearGradient(0,0,size,size);
    gradient.addColorStop(0,options.background);
    gradient.addColorStop(1,options.accent);
    fill=gradient;
  }
  ctx.fillStyle=fill;ctx.fillRect(0,0,size,size);
  ctx.fillStyle=options.foreground;
  ctx.textAlign="center";ctx.textBaseline="middle";
  const symbol=options.symbol==="initials"?"":(SYMBOLS[options.symbol]||"✦");
  const label=symbol||options.label;
  const fontScale=label.length>2?.39:label.length===2?.48:.6;
  ctx.font="800 "+Math.round(size*fontScale)+"px system-ui, sans-serif";
  ctx.shadowColor="rgba(0,0,0,.16)";ctx.shadowBlur=size*.035;
  ctx.fillText(label,size/2,size*.515);
  ctx.restore();
}

function svgSource(options){
  const radius=options.shape==="circle"?256:options.shape==="square"?0:94;
  const content=options.symbol==="initials"?options.label:(SYMBOLS[options.symbol]||"✦");
  const fontSize=content.length>2?200:content.length===2?250:310;
  const gradient=options.style==="gradient"
    ?'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+escapeXml(options.background)+'"/><stop offset="1" stop-color="'+escapeXml(options.accent)+'"/></linearGradient></defs>'
    :"";
  const fill=options.style==="gradient"?"url(#bg)":escapeXml(options.background);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><title>Nexauren favicon</title>'+gradient+
    '<rect x="8" y="8" width="496" height="496" rx="'+radius+'" fill="'+fill+'"/>'+
    '<text x="256" y="270" text-anchor="middle" dominant-baseline="middle" fill="'+escapeXml(options.foreground)+'" font-family="Arial,Helvetica,sans-serif" font-size="'+fontSize+'" font-weight="800">'+escapeXml(content)+'</text></svg>';
}

function canvasBlob(canvas,type="image/png"){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("The browser could not export this icon.")),type));
}
async function renderPng(size,options){
  const canvas=document.createElement("canvas");canvas.width=size;canvas.height=size;
  drawFaviconPreview(canvas,options);
  return canvasBlob(canvas);
}
async function makeIco(pngBlob){
  const png=new Uint8Array(await pngBlob.arrayBuffer());
  const header=new Uint8Array(22);
  const view=new DataView(header.buffer);
  view.setUint16(0,0,true);view.setUint16(2,1,true);view.setUint16(4,1,true);
  header[6]=32;header[7]=32;header[8]=0;header[9]=0;
  view.setUint16(10,1,true);view.setUint16(12,32,true);
  view.setUint32(14,png.byteLength,true);view.setUint32(18,22,true);
  return new Blob([header,png],{type:"image/x-icon"});
}

function loadGlobal(src,name){
  if(window[name])return Promise.resolve(window[name]);
  return new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src=src;script.async=true;
    script.onload=()=>window[name]?resolve(window[name]):reject(new Error(name+" failed to initialise."));
    script.onerror=()=>reject(new Error("Could not load the local "+name+" engine."));
    document.head.append(script);
  });
}
export async function runFaviconTool(param,language="en"){
  const pt=language==="pt",t=(en,ptText)=>pt?ptText:en;
  const options=readFaviconOptions(param);
  const JSZip=await loadGlobal("/vendor/jszip.min.js","JSZip");
  if(typeof JSZip!=="function")throw new Error(t("The ZIP package engine could not be loaded.","Não foi possível carregar o motor do pacote ZIP."));
  const zip=new JSZip(),folder=zip.folder("favicon");
  const svg=svgSource(options);
  folder.file("favicon.svg",svg);
  let png32=null,png180=null,png192=null;
  for(const size of SIZES){
    const blob=await renderPng(size,options);
    folder.file("favicon-"+size+"x"+size+".png",blob);
    if(size===32)png32=blob;
    if(size===180)png180=blob;
    if(size===192)png192=blob;
  }
  folder.file("favicon.ico",await makeIco(png32));
  folder.file("apple-touch-icon.png",png180);
  folder.file("site.webmanifest",JSON.stringify({
    name:"Nexauren website",short_name:"Nexauren",start_url:"/",
    display:"standalone",background_color:options.background,theme_color:options.background,
    icons:[
      {src:"/favicon/favicon-192x192.png",sizes:"192x192",type:"image/png"},
      {src:"/favicon/favicon-512x512.png",sizes:"512x512",type:"image/png"}
    ]
  },null,2));
  folder.file("browserconfig.xml",'<?xml version="1.0" encoding="utf-8"?><browserconfig><msapplication><tile><square150x150logo src="/favicon/favicon-192x192.png"/><TileColor>'+escapeXml(options.background)+'</TileColor></tile></msapplication></browserconfig>');
  const snippet='<link rel="icon" href="/favicon/favicon.ico" sizes="any">\n'+
    '<link rel="icon" type="image/svg+xml" href="/favicon/favicon.svg">\n'+
    '<link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png">\n'+
    '<link rel="manifest" href="/favicon/site.webmanifest">\n'+
    '<meta name="theme-color" content="'+escapeXml(options.background)+'">';
  const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}});
  return {
    text:t("Your favicon package is ready. Add the favicon folder to your website root, then copy these tags into the document head:\n\n","O pacote de favicon está pronto. Coloca a pasta favicon na raiz do website e copia estas etiquetas para o cabeçalho do documento:\n\n")+snippet,
    blob,name:"nexauren-favicon-package.zip",previewBlob:png192,previewMime:"image/png"
  };
}
