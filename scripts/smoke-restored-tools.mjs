import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import activeCatalog from "../data/activeTools.json" with { type: "json" };
import en from "../public/translations/en.json" with { type: "json" };
import es from "../public/translations/es.json" with { type: "json" };
import fr from "../public/translations/fr.json" with { type: "json" };
import de from "../public/translations/de.json" with { type: "json" };
const translations={en,es,fr,de};
import { renderSitePage } from "../worker/pages.js";

const base="http://127.0.0.1:8787";
const dist=resolve("dist");
const mimeTypes={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".wasm":"application/wasm",".pdf":"application/pdf"};
const server=createServer(async(request,response)=>{
 try{
  const pathname=decodeURIComponent(new URL(request.url||"/",base).pathname);
  const localeSegment=pathname.split("/")[1];
  const lang=["pt","es","fr","de"].includes(localeSegment)?localeSegment:"en";
  const rendered=renderSitePage(pathname,lang,activeCatalog,translations);
  if(rendered){
   response.writeHead(200,{"content-type":"text/html; charset=utf-8"});
   response.end(rendered);
   return;
  }
  let file=resolve(dist,"."+pathname);
  if(file!==dist&&!file.startsWith(dist+sep)){response.writeHead(403).end("Forbidden");return;}
  try{if((await stat(file)).isDirectory())file=resolve(file,"index.html");}
  catch{if(pathname.endsWith("/"))file=resolve(file,"index.html");}
  const body=await readFile(file);
  response.writeHead(200,{"content-type":mimeTypes[extname(file).toLowerCase()]||"application/octet-stream"});
  response.end(body);
 }catch(error){
  response.writeHead(404,{"content-type":"text/plain; charset=utf-8"});
  response.end("Preview asset not found: "+String(error?.message||error));
 }
});
await new Promise((resolveListen,reject)=>{server.once("error",reject);server.listen(8787,"127.0.0.1",resolveListen);});
const browser=await chromium.launch({headless:true});
const failures=[];
async function openTool(path){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.addInitScript(()=>{try{localStorage.setItem("nexauren_analytics_consent","denied");}catch{}});
 const response=await page.goto(base+path,{waitUntil:"domcontentloaded",timeout:30000});
 if(response?.status()!==200){const body=await response?.text().catch(()=>"");throw new Error(path+" returned HTTP "+response?.status()+"; body: "+String(body).slice(0,900));}
 await page.waitForSelector("form[data-tool-form] .run-button",{timeout:15000});
 return {page,errors};
}
async function run(page){
 await page.locator(".run-button").click();
 await page.waitForFunction(()=>{
  const output=document.querySelector("[data-tool-output]");
  const download=document.querySelector("[data-download-row]");
  const error=document.querySelector("[data-tool-error]");
  return (output&&!output.hidden)||(download&&!download.hidden)||(error&&!error.hidden);
 },{timeout:25000});
 const error=await page.locator("[data-tool-error]").textContent().catch(()=>"");
 if(await page.locator("[data-tool-error]").isVisible())throw new Error(error||"Tool returned an error.");
 return {
  text:await page.locator("[data-tool-output]").innerText().catch(()=>""),
  downloadable:await page.locator("[data-download-row]").isVisible()
 };
}
async function record(name,fn){
 try{
  await fn();
  console.log("PASS "+name);
 }catch(error){
  failures.push(name+": "+(error?.stack||String(error)));
  console.error("FAIL "+name+": "+error);
 }
}

try{
 await record("default form values satisfy browser validation across all tools",async()=>{
  const auditPage=await browser.newPage();
  const problems=[];
  for(const tool of activeCatalog.tools){
   const route=tool.path.endsWith("/")?tool.path:tool.path+"/";
   const html=renderSitePage(route,"en",activeCatalog,translations);
   if(!html)throw new Error("Could not render "+tool.id+" for the form audit.");
   const invalid=await auditPage.evaluate(markup=>{
    const doc=new DOMParser().parseFromString(markup,"text/html");
    return [...doc.querySelectorAll('form[data-tool-form] [data-param]')]
     .filter(control=>control.value!==""&&!control.validity.valid)
     .map(control=>({
      name:control.dataset.param||control.name||control.type,
      type:control.type||control.tagName.toLowerCase(),
      value:control.value,
      rule:control.validationMessage
     }));
   },html);
   if(invalid.length)problems.push({tool:tool.id,invalid});
  }
  await auditPage.close();
  if(problems.length)throw new Error("Invalid default form values: "+JSON.stringify(problems));
 });
 await record("image rotate PNG",async()=>{
  const {page,errors}=await openTool("/tools/image-rotate/");
  const data=await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=2;canvas.height=3;
   const context=canvas.getContext("2d");context.fillStyle="#2563EB";context.fillRect(0,0,2,3);
   return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[data-file]').setInputFiles({
   name:"smoke.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")
  });
  await page.locator('[data-param="a"]').selectOption("90");
  const result=await run(page);
  if(!result.text.includes("Image processed: 3 × 2 px")||!result.downloadable)throw new Error("Unexpected image rotation result: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("image compressor fallback without FileReader",async()=>{
  const {page,errors}=await openTool("/tools/image-compressor/");
  await page.evaluate(()=>{
   Object.defineProperty(window,"createImageBitmap",{configurable:true,value:async()=>{throw new Error("Simulated decoder fallback");}});
   Object.defineProperty(window,"FileReader",{configurable:true,value:class{readAsDataURL(){throw new Error("FileReader must not be used for image decoding.");}}});
  });
  const data=await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=768;canvas.height=768;
   const context=canvas.getContext("2d");
   const pixels=context.createImageData(canvas.width,canvas.height);
   let seed=20261222;
   for(let i=0;i<pixels.data.length;i+=4){
    seed=(seed*1664525+1013904223)>>>0;
    pixels.data[i]=(seed>>>24)&255;
    pixels.data[i+1]=(seed>>>16)&255;
    pixels.data[i+2]=(seed>>>8)&255;
    pixels.data[i+3]=255;
   }
   context.putImageData(pixels,0,0);
   return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[data-file]').setInputFiles({
   name:"nexauren-fallback.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")
  });
  const result=await run(page);
  if(!result.text.includes("Image processed:")||!result.text.includes("Saved:")||!result.downloadable)throw new Error("The image compressor did not complete through the browser URL fallback: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("HEIC image identified by bytes even with JPG name",async()=>{
  const {page,errors}=await openTool("/tools/image-info/");
  await page.evaluate(()=>{
   Object.defineProperty(window,"createImageBitmap",{configurable:true,value:async()=>{throw new Error("Force local codec fallback");}});
   Object.defineProperty(window,"Image",{configurable:true,writable:true,value:class{
    set src(_value){queueMicrotask(()=>this.onerror?.(new Error("Force local codec fallback"))); }
   }});
  });
  const heic="AAAAGGZ0eXBoZWljAAAAAG1pZjFoZWljAAABLm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAHBpY3QAAAAAAAAAAAAAAAAAAAAADnBpdG0AAAAAAAEAAAAiaWxvYwAAAABEQAABAAEAAAAAAU4AAQAAAAAAAAClAAAAI2lpbmYAAAAAAAEAAAAVaW5mZQIAAAAAAQAAaHZjMQAAAACuaXBycAAAAJFpcGNvAAAAdWh2Y0MBA3AAAAAAAAAAAAAe8AD8/fj4AAAPAyAAAQAYQAEMAf//A3AAAAMAkAAAAwAAAwAeugJAIQABAChCAQEDcAAAAwCQAAADAAADAB6gIIEFlupJKa5sCAAAAwAIAAADAAhAIgABAAdEAcFysCJAAAAAFGlzcGUAAAAAAAAAQAAAAEAAAAAVaXBtYQAAAAAAAAABAAECgQIAAACtbWRhdAAAAKEmAa8TgIGSEXXAGM2sfMMD8HKXsBNBYjkEW6//QKl1HfLCc/SN/bWOG2ARaa8rk4JsxRuKJFz/vIlnrSBv0Pk7pYMv503LniUfVt0RGOMyTBZVcbnDhlXs0nsTVObq7679Fh7MfXPARYndCrwpKWSNTQcCjNVYWPVOenDxU81lLBnE070xnN107IoLiTNywdiNWzedf/q6zzV3iwZflrO94A==";
  await page.locator('input[data-file]').setInputFiles({
   name:"phone-photo.jpg",mimeType:"image/jpeg",buffer:Buffer.from(heic,"base64")
  });
  const result=await run(page);
  if(!result.text.includes("Format: HEIC/HEIF")||!result.text.includes("Dimensions:"))throw new Error("HEIC signature was not detected and decoded: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("AVIF image decoded by local codec even with JPG name",async()=>{
  const {page,errors}=await openTool("/tools/image-info/");
  await page.evaluate(()=>{
   Object.defineProperty(window,"createImageBitmap",{configurable:true,value:async()=>{throw new Error("Force local codec fallback");}});
   Object.defineProperty(window,"Image",{configurable:true,writable:true,value:class{
    set src(_value){queueMicrotask(()=>this.onerror?.(new Error("Force local codec fallback"))); }
   }});
  });
  const avif="AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAA"+
"AAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBp"+
"dG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAACYAAAAoaWlu"+
"ZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABL"+
"aXBjbwAAABRpc3BlAAAAAAAAADIAAAAyAAAAEHBpeGkAAAAAAwgICAAAAAxh"+
"djFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEE"+
"AQKDBAAAAC5tZGF0EgAKCRgVccWiBAQNCDIXGEAAAFAFgLTbahwwuR4aw2Qp"+
"PLxfwIA=";
  await page.locator('input[data-file]').setInputFiles({
   name:"avif-photo.jpg",mimeType:"image/jpeg",buffer:Buffer.from(avif,"base64")
  });
  const result=await run(page);
  if(!result.text.includes("Format: AVIF")||!result.text.includes("Dimensions:"))throw new Error("AVIF signature was not detected and decoded: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("large image metadata with bounded raster memory",async()=>{
  const {page,errors}=await openTool("/tools/image-info/");
  const data=await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=5000;canvas.height=4000;
   const context=canvas.getContext("2d");
   const gradient=context.createLinearGradient(0,0,5000,4000);
   gradient.addColorStop(0,"#0D8052");gradient.addColorStop(1,"#B8E6C7");
   context.fillStyle=gradient;context.fillRect(0,0,5000,4000);
   return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[data-file]').setInputFiles({
   name:"large-dimensions.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")
  });
  const result=await run(page);
  if(!result.text.includes("5000 × 4000 px")||!result.text.includes("Processing resolution:"))throw new Error("Large image metadata or automatic raster scaling was not reported: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("Favicon Studio live preview and downloadable package",async()=>{
  const {page,errors}=await openTool("/tools/favicon-generator/");
  const canvas=page.locator("canvas[data-favicon-canvas]");
  await canvas.waitFor({state:"visible",timeout:10000});
  await page.waitForFunction(()=>document.querySelector("canvas[data-favicon-canvas]")?.dataset.ready==="true",{timeout:10000});
  const before=await canvas.evaluate(element=>element.toDataURL("image/png"));
  await page.locator('[data-param="a"]').fill("NX");
  await page.locator('[data-param="b"]').selectOption("spark");
  await page.locator('[data-param="c"]').fill("#14532D");
  await page.locator('[data-param="g"]').fill("#86EFAC");
  const after=await canvas.evaluate(element=>element.toDataURL("image/png"));
  if(before===after)throw new Error("The favicon preview did not react to the design controls.");
  const result=await run(page);
  const preview=await page.locator("[data-result-preview]").isVisible();
  const filename=await page.locator("[data-download]").getAttribute("download");
  if(!result.downloadable||!result.text.includes('rel="icon"')||!result.text.includes("site.webmanifest"))throw new Error("The favicon output is missing the installation snippet or ZIP package: "+result.text);
  if(!preview||filename!=="nexauren-favicon-package.zip")throw new Error("The favicon preview or ZIP download was not displayed.");
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("unreadable image shows a specific error",async()=>{
  const {page,errors}=await openTool("/tools/image-info/");
  const broken=Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A,0,0,0,0,0,0]);
  await page.locator('input[data-file]').setInputFiles({
   name:"broken.png",mimeType:"image/png",buffer:broken
  });
  await page.locator(".run-button").click();
  await page.locator("[data-tool-error]").waitFor({state:"visible",timeout:15000});
  const message=await page.locator("[data-tool-error]").innerText();
  if(!/PNG|decoder|damaged|incomplete/i.test(message))throw new Error("Unreadable image did not produce a clear format/decoder message: "+message);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("localized Favicon Studio pages",async()=>{
  const cases=[
   {path:"/es/tools/favicon-generator/",lang:"es",heading:"Creador de favicon"},
   {path:"/fr/tools/favicon-generator/",lang:"fr",heading:"Studio de favicon"},
   {path:"/de/tools/favicon-generator/",lang:"de",heading:"Favicon-Studio"}
  ];
  for(const item of cases){
   const {page,errors}=await openTool(item.path);
   const lang=await page.locator("html").getAttribute("lang");
   const h1=await page.locator("h1").first().innerText();
   if(lang!==item.lang||h1!==item.heading)throw new Error(item.lang+" favicon page is not localized: "+lang+" / "+h1);
   if(await page.locator("canvas[data-favicon-canvas]").count()!==1)throw new Error(item.lang+" favicon preview is missing.");
   if(errors.length)throw new Error(errors.join("; "));
   await page.close();
  }
 });
 await record("PDF rotate",async()=>{
  const pdf=await PDFDocument.create();pdf.addPage([300,400]);pdf.addPage([400,300]);
  const bytes=Buffer.from(await pdf.save());
  const {page,errors}=await openTool("/tools/pdf-rotate/");
  await page.locator('input[data-file]').setInputFiles({name:"smoke.pdf",mimeType:"application/pdf",buffer:bytes});
  await page.locator('[data-param="a"]').selectOption("90");
  const result=await run(page);
  if(!result.text.includes("Rotated 2 pages by 90 degrees")||!result.downloadable)throw new Error("Unexpected PDF rotation result: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("image watermark default controls are valid",async()=>{
  const {page,errors}=await openTool("/tools/image-watermark/");
  const data=await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=64;canvas.height=64;
   const context=canvas.getContext("2d");context.fillStyle="#0D8052";context.fillRect(0,0,64,64);
   return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[data-file]').setInputFiles({name:"watermark-test.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")});
  const validity=await page.locator("form[data-tool-form]").evaluate(form=>({valid:form.checkValidity(),invalid:[...form.querySelectorAll("input,select")].filter(input=>!input.validity.valid).map(input=>({name:input.dataset.param,value:input.value,validation:input.validationMessage}))}));
  if(!validity.valid)throw new Error("Image watermark defaults are invalid: "+JSON.stringify(validity.invalid));
  const result=await run(page);
  if(!result.downloadable)throw new Error("Image watermark did not produce a downloadable image.");
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("PDF compressor defaults are valid and compression runs",async()=>{
  const {page,errors}=await openTool("/tools/pdf-compressor/");
  const imageData=await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=800;canvas.height=1000;
   const context=canvas.getContext("2d"),image=context.createImageData(800,1000);
   let seed=123456789;
   for(let i=0;i<image.data.length;i+=4){
    seed=(seed*1664525+1013904223)>>>0;
    image.data[i]=seed&255;image.data[i+1]=(seed>>>8)&255;image.data[i+2]=(seed>>>16)&255;image.data[i+3]=255;
   }
   context.putImageData(image,0,0);
   return canvas.toDataURL("image/png").split(",")[1];
  });
  const source=await PDFDocument.create();
  const embedded=await source.embedPng(Buffer.from(imageData,"base64"));
  source.addPage([600,800]).drawImage(embedded,{x:0,y:0,width:600,height:800});
  const bytes=Buffer.from(await source.save());
  await page.locator('input[data-file]').setInputFiles({name:"compression-test.pdf",mimeType:"application/pdf",buffer:bytes});
  const validity=await page.locator("form[data-tool-form]").evaluate(form=>({valid:form.checkValidity(),invalid:[...form.querySelectorAll("input,select")].filter(input=>!input.validity.valid).map(input=>({name:input.dataset.param,value:input.value,validation:input.validationMessage}))}));
  if(!validity.valid)throw new Error("PDF compressor defaults are invalid: "+JSON.stringify(validity.invalid));
  const result=await run(page);
  if(!result.downloadable||!result.text.includes("PDF compressed:"))throw new Error("PDF compression did not complete: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("PDF to JPG uses bounded raster engine",async()=>{
  const pdf=await PDFDocument.create();const pageDoc=pdf.addPage([300,400]);pageDoc.drawText("Nexauren PDF rendering test");
  const bytes=Buffer.from(await pdf.save());
  const {page,errors}=await openTool("/tools/pdf-to-jpg/");
  const failedRequests=[];
  page.on("console",message=>{if(message.type()==="error")failedRequests.push("console: "+message.text());});
  page.on("requestfailed",request=>failedRequests.push("request: "+request.url()+" "+request.failure()?.errorText));
  await page.locator('input[data-file]').setInputFiles({name:"render-test.pdf",mimeType:"application/pdf",buffer:bytes});
  const validity=await page.locator("form[data-tool-form]").evaluate(form=>({valid:form.checkValidity(),invalid:[...form.querySelectorAll("input,select")].filter(input=>!input.validity.valid).map(input=>({name:input.dataset.param,value:input.value,validation:input.validationMessage}))}));
  if(!validity.valid)throw new Error("PDF to JPG defaults are invalid: "+JSON.stringify(validity.invalid));
  let result;
  try{result=await run(page);}
  catch(error){
   const state=await page.evaluate(()=>({
    progress:document.querySelector("[data-progress-label]")?.textContent,
    error:document.querySelector("[data-tool-error]")?.textContent,
    outputHidden:document.querySelector("[data-tool-output]")?.hidden,
    downloadHidden:document.querySelector("[data-download-row]")?.hidden,
    runDisabled:document.querySelector(".run-button")?.disabled
   }));
   throw new Error(error.message+"; state="+JSON.stringify(state)+"; pageErrors="+errors.join("|")+"; requestErrors="+failedRequests.join("|"));
  }
  if(!result.text.includes("Exported 1 PDF pages as JPG images.")||!result.downloadable)throw new Error("PDF page raster export failed: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("audio reverse WAV",async()=>{
  const sampleRate=44100,samples=sampleRate,channels=1,bytesPerSample=2;
  const data=Buffer.alloc(44+samples*bytesPerSample);
  data.write("RIFF",0);data.writeUInt32LE(36+samples*bytesPerSample,4);data.write("WAVE",8);
  data.write("fmt ",12);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(channels,22);
  data.writeUInt32LE(sampleRate,24);data.writeUInt32LE(sampleRate*channels*bytesPerSample,28);
  data.writeUInt16LE(channels*bytesPerSample,32);data.writeUInt16LE(16,34);
  data.write("data",36);data.writeUInt32LE(samples*bytesPerSample,40);
  for(let i=0;i<samples;i++)data.writeInt16LE(Math.round(Math.sin(2*Math.PI*440*i/sampleRate)*12000),44+i*2);
  const {page,errors}=await openTool("/tools/audio-reverse/");
  await page.locator('input[data-file]').setInputFiles({name:"tone.wav",mimeType:"audio/wav",buffer:data});
  const result=await run(page);
  if(!result.text.includes("Audio reversed.")||!result.text.includes("Duration: 1.00 s")||!result.downloadable)throw new Error("Unexpected audio result: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("discount calculator",async()=>{
  const {page,errors}=await openTool("/tools/discount-calculator/");
  await page.locator('[data-param="a"]').fill("100");
  await page.locator('[data-param="b"]').fill("25");
  const result=await run(page);
  if(!result.text.includes("Final price: 75"))throw new Error("Unexpected discount result: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("Portuguese date calculator",async()=>{
  const {page,errors}=await openTool("/pt/tools/date-difference/");
  const title=await page.title();
  if(!title.toLowerCase().includes("calculadora de diferença entre datas"))throw new Error("Portuguese title is missing: "+title);
  await page.locator('[data-param="a"]').fill("2026-01-01");
  await page.locator('[data-param="b"]').fill("2026-01-31");
  const result=await run(page);
  if(!result.text.includes("30 dias"))throw new Error("Unexpected date result: "+result.text);
  if(errors.length)throw new Error(errors.join("; "));
  await page.close();
 });
 await record("Spanish, French and German localized pages",async()=>{
  const cases=[
   {path:"/es/tools/pdf-rotate/",lang:"es",expected:"Girar páginas PDF"},
   {path:"/fr/tools/audio-reverse/",lang:"fr",expected:"Inverser l’audio"},
   {path:"/de/tools/discount-calculator/",lang:"de",expected:"Rabattrechner"}
  ];
  for(const item of cases){
   const {page,errors}=await openTool(item.path);
   const title=await page.title();
   const h1=await page.locator("h1").first().innerText();
   const lang=await page.locator("html").getAttribute("lang");
   if(!title.toLowerCase().includes(item.expected.toLowerCase()))throw new Error(item.lang+" title missing: "+title);
   if(!h1.toLowerCase().includes(item.expected.toLowerCase()))throw new Error(item.lang+" H1 missing: "+h1);
   if(lang!==item.lang)throw new Error(item.lang+" html lang is "+lang);
   if(errors.length)throw new Error(errors.join("; "));
   await page.close();
  }
 });
 await record("Homepage language selector and equivalent routes",async()=>{
  const cases=[
   {path:"/",from:"en",to:"es",expected:"/es/tools/"},
   {path:"/pt/",from:"pt",to:"en",expected:"/"}
  ];
  for(const item of cases){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await page.addInitScript(()=>{try{localStorage.setItem("nexauren_analytics_consent","denied");}catch{}});
   const errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   const response=await page.goto(base+item.path,{waitUntil:"domcontentloaded",timeout:30000});
   if(response?.status()!==200)throw new Error(item.path+" homepage returned HTTP "+response?.status());
   const select=page.locator("[data-language-switch]:visible").first();
   await select.waitFor({state:"visible",timeout:10000});
   if(await select.locator("option").count()!==5)throw new Error(item.path+" homepage selector must contain exactly five languages.");
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
   if(overflow)throw new Error(item.path+" homepage header overflows a 390px mobile viewport.");
   await select.selectOption(item.to);
   await page.waitForURL(url=>url.pathname===item.expected,{timeout:10000});
   if(new URL(page.url()).pathname!==item.expected)throw new Error("Language switch navigated to "+new URL(page.url()).pathname+" instead of "+item.expected+".");
   if(errors.length)throw new Error("Homepage JavaScript errors: "+errors.join("; "));
   console.log("PASS homepage language "+item.from+" → "+item.to);
   await page.close();
  }
 });
 await record("Responsive catalog search in all five languages",async()=>{
  const cases=[
   {prefix:"",lang:"en",term:"discount"},
   {prefix:"/pt",lang:"pt-PT",term:"desconto"},
   {prefix:"/es",lang:"es",term:"descuento"},
   {prefix:"/fr",lang:"fr",term:"remise"},
   {prefix:"/de",lang:"de",term:"rabatt"}
  ];
  for(const item of cases){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const errors=[];
   page.on("pageerror",error=>errors.push(error.message));
   await page.addInitScript(()=>{try{localStorage.setItem("nexauren_analytics_consent","denied");}catch{}});
   const response=await page.goto(base+item.prefix+"/tools/",{waitUntil:"domcontentloaded",timeout:30000});
   if(response?.status()!==200)throw new Error(item.lang+" catalog returned HTTP "+response?.status());
   await page.waitForSelector(".catalog-page .catalog-category-grid",{timeout:15000});
   const htmlLang=await page.locator("html").getAttribute("lang");
   if(htmlLang!==item.lang)throw new Error(item.lang+" catalog lang is "+htmlLang);
   if(await page.locator(".catalog-category-card").count()!==11)throw new Error(item.lang+" catalog does not show all 11 categories.");
   if(await page.locator(".catalog-group[open]").count()!==0)throw new Error(item.lang+" catalog groups should start collapsed.");
   if(await page.locator("[data-language-switch]").first().locator("option").count()!==5)throw new Error(item.lang+" language selector must contain exactly five choices.");
   const layout=await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const overflowing=[...document.querySelectorAll("body *")].map(el=>{
     const rect=el.getBoundingClientRect();
     return {tag:el.tagName,className:typeof el.className==="string"?el.className:"",id:el.id,left:Math.round(rect.left),right:Math.round(rect.right),width:Math.round(rect.width)};
    }).filter(item=>item.right>width+1).sort((a,b)=>b.right-a.right).slice(0,8);
    return {clientWidth:width,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>width,items:overflowing};
   });
   if(layout.overflow)throw new Error(item.lang+" catalog has horizontal overflow: "+JSON.stringify(layout));
   const search=page.locator("[data-directory-search]");
   await search.fill(item.term);
   await page.waitForFunction(()=>document.querySelectorAll('.catalog-groups [data-directory-tool]:not([hidden])').length>0,{timeout:10000});
   const visible=await page.locator(".catalog-groups [data-directory-tool]:visible").count();
   if(visible<1)throw new Error(item.lang+" search returned no visible tools for "+item.term+".");
   if(await page.locator("[data-catalog-discovery]:not([hidden])").count()!==0)throw new Error(item.lang+" search did not focus the result list.");
   if(await page.locator(".catalog-group[open]").count()<1)throw new Error(item.lang+" matching category did not expand.");
   const resultCount=await page.locator("[data-directory-count]").innerText();
   if(!resultCount.includes(String(visible)))throw new Error(item.lang+" result count "+resultCount+" does not match "+visible+".");
   if(errors.length)throw new Error(item.lang+" catalog JS error: "+errors.join("; "));
   console.log("PASS catalog "+item.lang+" — "+visible+" matching tools");
   await page.close();
  }
 });
}finally{
 await browser.close();
 await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length){
 for(const failure of failures)console.error(failure);
 process.exit(1);
}
console.log("Restored tools, five-language pages and responsive catalog passed in Chromium.");
