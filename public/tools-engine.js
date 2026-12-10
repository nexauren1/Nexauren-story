(() => {
"use strict";
const main=document.querySelector("main[data-tool-id]");
if(!main)return;
const id=main.dataset.toolId,kind=main.dataset.toolKind;
const $=s=>main.querySelector(s);
const form=$("[data-tool-form]"),fileInput=$("[data-file]"),fileName=$("[data-file-name]"),output=$("[data-tool-output]"),empty=$("[data-result-empty]"),error=$("[data-tool-error]"),downloadRow=$("[data-download-row]"),download=$("[data-download]"),copy=$("[data-copy]");
const pt=document.documentElement.lang.toLowerCase().startsWith("pt");
const tr=(english,portuguese)=>pt?portuguese:english;
const textInput=$("[data-main-input]");
let currentText="",currentBlob=null,currentUrl="",busy=false;
const param=k=>{const field=$('[data-param="'+k+'"]');if(!field)return "";if(field.type==="checkbox")return field.checked?"true":"";return String(field.value??"").trim();};
const sizeLabel=n=>n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(2)+" MB";
const showError=msg=>{error.textContent=msg;error.hidden=false;};
function progress(value,label){$("[data-progress-value]").textContent=value+"%";$("[data-progress-bar]").style.width=value+"%";$("[data-progress-label]").textContent=label|| (pt?"A processar…":"Processing…");$("[data-result-badge]").textContent=value>=100?(pt?"Concluído":"Complete"):(pt?"A processar":"Working");main.classList.toggle("engine-busy",value>0&&value<100);}
function result(value,blob,name){
 currentText=typeof value==="string"?value:"";
 output.textContent=currentText;output.hidden=!currentText;empty.hidden=!!currentText||!!blob;
 currentBlob=blob||null;
 if(currentUrl)URL.revokeObjectURL(currentUrl);
 currentUrl=blob?URL.createObjectURL(blob):"";
 downloadRow.hidden=!blob;
 if(blob){download.href=currentUrl;download.download=name||"nexauren-result";$("[data-download-name]").textContent=name||"nexauren-result";}
 copy.disabled=!currentText;
}
function parseCsv(source){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<source.length;i++){const ch=source[i];if(ch==='"'&&quoted&&source[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=!quoted;else if(ch===","&&!quoted){row.push(cell);cell="";}else if((ch==="\n"||ch==="\r")&&!quoted){if(ch==="\r"&&source[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell="";}else cell+=ch;}
 row.push(cell);if(row.some(x=>x.length))rows.push(row);if(quoted)throw new Error(pt?"CSV contém aspas sem par.":"CSV contains unmatched quotes.");return rows;
}
function slugify(v){return v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function escapeHtml(v){return v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function base64Utf8(v){const bytes=new TextEncoder().encode(v);let binary="";bytes.forEach(b=>binary+=String.fromCharCode(b));return btoa(binary);}
function decodeBase64(v){const raw=atob(v.trim());return new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));}
function parseRanges(v,total){const set=new Set();for(const part of v.split(",")){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw new Error(pt?"Indica páginas como 1-3,5.":"Enter pages like 1-3,5.");const a=+m[1],b=+(m[2]||m[1]);if(a<1||b<a||b>total)throw new Error((pt?"As páginas devem estar entre 1 e ":"Pages must be between 1 and ")+total+".");for(let p=a;p<=b;p++)set.add(p-1);}return [...set].sort((a,b)=>a-b);}
function parsePageSequence(value,total){
 const pages=[];
 const seen=new Set();
 for(const part of value.split(",")){
  const match=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!match)throw new Error(tr("Enter page order like 3,1,2 or 1-3,5.","Indica a ordem como 3,1,2 ou 1-3,5."));
  const first=Number(match[1]),last=Number(match[2]||match[1]);
  if(first<1||last<first||last>total)throw new Error(tr("Every page must be between 1 and ","Cada página deve estar entre 1 e ")+total+".");
  for(let page=first;page<=last;page++){
   if(seen.has(page))throw new Error(tr("Do not repeat a page in the new order.","Não repitas uma página na nova ordem."));
   seen.add(page);
   pages.push(page-1);
  }
 }
 if(!pages.length)throw new Error(tr("Enter at least one page.","Indica pelo menos uma página."));
 if(pages.length!==total)throw new Error(tr("Include every page exactly once to reorder the full document.","Inclui todas as páginas uma única vez para reordenar o documento completo."));
 return pages;
}

function rgbChannels(hex){let s=String(hex).trim().replace(/^#/,"");if(/^[0-9a-f]{3}$/i.test(s))s=s.split("").map(c=>c+c).join("");if(!/^[0-9a-f]{6}$/i.test(s))throw new Error(pt?"Introduz uma cor HEX válida.":"Enter a valid HEX colour.");return [parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16)];}
function rgbHex(r,g,b){const values=[r,g,b].map(n=>Math.max(0,Math.min(255,Math.round(Number(n)))));if(values.some(n=>!Number.isFinite(n)))throw new Error(pt?"Os canais RGB devem ser números.":"RGB channels must be numbers.");return "#"+values.map(n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();}
function luminance(rgb){const c=rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];}
async function textOperation(v){
 const lines=v.replace(/\r\n/g,"\n").split("\n"),a=param("a"),b=param("b"),c=param("c"),enc=new TextEncoder(),dec=new TextDecoder();
 switch(id){
 case "uuid-generator":return crypto.randomUUID();
 case "password-generator":{const n=Math.max(8,Math.min(128,Number(a)||24)),abc="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*+-_",rnd=crypto.getRandomValues(new Uint32Array(n));return Array.from(rnd,x=>abc[x%abc.length]).join("");}
 case "random-number-generator":{const min=Number(a||0),max=Number(b||100),count=Math.max(1,Math.min(100,Number(c)||10));if(!Number.isFinite(min)||!Number.isFinite(max)||max<min)throw new Error(pt?"Define um intervalo válido.":"Enter a valid range.");const rnd=crypto.getRandomValues(new Uint32Array(count));return Array.from(rnd,x=>String(Math.floor(x/4294967296*(max-min+1))+min)).join("\n");}
 case "text-toolbox":return tr("WORDS: ","PALAVRAS: ")+(v.trim()?v.trim().split(/\s+/u).length:0)+"\n"+tr("CHARACTERS: ","CARACTERES: ")+v.length+"\n"+tr("LINES: ","LINHAS: ")+(v?lines.length:0)+"\n"+tr("CLEAN TEXT:\n","TEXTO LIMPO:\n")+lines.map(x=>x.replace(/[ \t]+/g," ").trim()).filter(Boolean).join("\n")+"\n"+tr("UNIQUE LINES: ","LINHAS ÚNICAS: ")+[...new Set(lines.map(x=>x.trim()).filter(Boolean))].length;
 case "text-case-converter":{const words=v.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean),mode=(a||"camelCase").toLowerCase();if(mode==="camelcase")return words.map((x,i)=>i?x[0].toUpperCase()+x.slice(1).toLowerCase():x.toLowerCase()).join("");if(mode==="pascalcase")return words.map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase()).join("");if(mode==="snake_case")return words.map(x=>x.toLowerCase()).join("_");if(mode==="kebab-case")return words.map(x=>x.toLowerCase()).join("-");if(mode==="constant_case")return words.map(x=>x.toUpperCase()).join("_");if(mode==="dot.case")return words.map(x=>x.toLowerCase()).join(".");if(mode==="sentence")return words.map(x=>x.toLowerCase()).join(" ").replace(/^\p{L}/u,x=>x.toUpperCase());throw new Error(tr("Choose camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, dot.case or sentence.","Escolhe camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, dot.case ou sentence."));}
 case "text-find-replace":{
  if(!a)throw new Error(tr("Enter the text to find.","Introduz o texto a localizar."));
  const caseSensitive=param("c")==="true",wholeWord=param("d")==="true",firstOnly=param("e")==="true";
  const escaped=a.split("").map(character=>"\\^$.*+?()[]{}|".includes(character)?"\\"+character:character).join("");
  const pattern=wholeWord?"(^|[^\\p{L}\\p{N}_])("+escaped+")(?=$|[^\\p{L}\\p{N}_])":escaped;
  const flags=(caseSensitive?"":"i")+(firstOnly?"u":"gu");
  let count=0;
  const replaced=v.replace(new RegExp(pattern,flags),(...matches)=>{count+=1;return wholeWord?matches[1]+b:b;});
  return replaced+"\n\n"+tr("Replacements: ","Substituições: ")+count;
 }
 case "text-word-counter":return tr("WORDS  ","PALAVRAS  ")+(v.trim()?v.trim().split(/\s+/u).length:0)+"\n"+tr("CHARACTERS  ","CARACTERES  ")+v.length+"\n"+tr("WITHOUT SPACES  ","SEM ESPAÇOS  ")+v.replace(/\s/g,"").length+"\n"+tr("LINES  ","LINHAS  ")+(v?lines.length:0)+"\n"+tr("PARAGRAPHS  ","PARÁGRAFOS  ")+(v.trim()?v.trim().split(/\n\s*\n/).length:0);
 case "text-character-counter":return tr("Characters: ","Caracteres: ")+v.length+"\n"+tr("Without spaces: ","Sem espaços: ")+v.replace(/\s/g,"").length+"\n"+tr("UTF-8 bytes: ","Bytes UTF-8: ")+enc.encode(v).length;
 case "text-uppercase":return v.toLocaleUpperCase();
 case "text-lowercase":return v.toLocaleLowerCase();
 case "text-title-case":return v.toLocaleLowerCase().replace(/(^|[\s-])\p{L}/gu,x=>x.toLocaleUpperCase());
 case "text-clean-spaces":return lines.map(x=>x.replace(/[ \t]+/g," ").trim()).filter(Boolean).join("\n");
 case "text-sort-lines":return [...lines].map(x=>x.trim()).filter(Boolean).sort((x,y)=>x.localeCompare(y,pt?"pt":"en")).join("\n");
 case "text-unique-lines":return [...new Set(lines.map(x=>x.trim()).filter(Boolean))].join("\n");
 case "text-reverse-lines":return [...lines].reverse().join("\n");
 case "text-slug":return slugify(v);
 case "base64-encode":return base64Utf8(v);
 case "base64-decode":return decodeBase64(v);
 case "url-encode":return encodeURIComponent(v);
 case "url-decode":return decodeURIComponent(v);
 case "html-escape":return escapeHtml(v);
 case "html-unescape":{const el=document.createElement("textarea");el.innerHTML=v;return el.value;}
 case "csv-to-json":{const rows=parseCsv(v);if(rows.length<2)throw new Error(pt?"Adiciona cabeçalho e pelo menos uma linha.":"Add a header and at least one data row.");const headers=rows[0];return JSON.stringify(rows.slice(1).map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||""]))),null,2);}
 case "json-to-csv":{const data=JSON.parse(v);if(!Array.isArray(data)||!data.length||typeof data[0]!=="object")throw new Error(tr("JSON must be a non-empty list of objects.","O JSON deve ser uma lista não vazia de objectos."));const headers=[...new Set(data.flatMap(x=>Object.keys(x)))],quote=x=>'"'+String(x??"").replace(/"/g,'""')+'"';return [headers.map(quote).join(","),...data.map(row=>headers.map(h=>quote(row[h])).join(","))].join("\n");}
 case "text-to-binary":return [...enc.encode(v)].map(x=>x.toString(2).padStart(8,"0")).join(" ");
 case "binary-to-text":{const bits=v.trim().split(/\s+/);if(!bits.length||bits.some(x=>!/^[01]{8}$/.test(x)))throw new Error(pt?"Usa grupos de 8 bits separados por espaços.":"Use groups of 8 bits separated by spaces.");return dec.decode(new Uint8Array(bits.map(x=>parseInt(x,2))));}
 case "json-formatter":return JSON.stringify(JSON.parse(v),null,2);
 case "json-minifier":return JSON.stringify(JSON.parse(v));
 case "json-validator":JSON.parse(v);return pt?"JSON válido. A estrutura foi interpretada sem erros.":"Valid JSON. The structure was parsed successfully.";
 case "jwt-decoder":{const parts=v.trim().split(".");if(parts.length!==3)throw new Error(tr("JWT must contain three dot-separated parts.","O JWT deve conter três partes separadas por pontos."));const parse=s=>JSON.stringify(JSON.parse(decodeBase64(s.replace(/-/g,"+").replace(/_/g,"/"))),null,2);return tr("HEADER\n","CABEÇALHO\n")+parse(parts[0])+"\n\n"+tr("PAYLOAD\n","CONTEÚDO\n")+parse(parts[1])+"\n\n"+tr("The signature has not been verified.","A assinatura não foi verificada.");}
 case "regex-tester":{const flags=b.includes("g")?b:b+"g",re=new RegExp(a,flags),matches=[...v.matchAll(re)];return matches.length?matches.map((m,i)=>(i+1)+". "+m[0]+" ("+(pt?"posição ":"position ")+m.index+")").join("\n"):(pt?"Nenhuma correspondência encontrada.":"No matches found.");}
 case "timestamp-converter":{const n=Number(v.trim());if(!Number.isFinite(n))throw new Error(tr("Enter a Unix timestamp in seconds or milliseconds.","Introduz um timestamp Unix em segundos ou milissegundos."));const date=new Date(Math.abs(n)<1e12?n*1000:n);if(Number.isNaN(date.getTime()))throw new Error(tr("Timestamp out of range.","Timestamp fora do intervalo válido."));return "ISO: "+date.toISOString()+"\n"+tr("Local: ","Local: ")+date.toLocaleString()+"\nUnix (s): "+Math.floor(date.getTime()/1000);}
 case "url-parser":{const u=new URL(v.trim());return JSON.stringify({protocol:u.protocol,hostname:u.hostname,port:u.port,pathname:u.pathname,query:Object.fromEntries(u.searchParams),hash:u.hash},null,2);}
 case "css-minifier":return v.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\s+/g," ").replace(/\s*([{}:;,])\s*/g,"$1").trim();
 case "sha256-generator":{const digest=await crypto.subtle.digest("SHA-256",enc.encode(v));return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");}
 case "lorem-generator":{const words="lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua".split(" "),n=Math.max(10,Math.min(1000,Number(a)||80));return Array.from({length:n},(_,i)=>words[i%words.length]).join(" ")+ ".";}
 default:throw new Error(tr("This operation is not available yet.","Esta operação ainda não está disponível."));
 }
}
function calculator(v){
 const a=Number(param("a").replace(",",".")),b=Number(param("b").replace(",",".")),c=Number(param("c").replace(",",".")),fmt=n=>Number.isFinite(n)?new Intl.NumberFormat(pt?"pt-PT":"en-GB",{maximumFractionDigits:6}).format(n):"—";
 switch(id){
 case "percentage-calculator":if(param("a")===""||param("b")==="")throw new Error(tr("Enter both the value and percentage.","Introduz o valor e a percentagem."));if(!Number.isFinite(a)||!Number.isFinite(b))throw new Error(tr("Enter valid numbers.","Introduz números válidos."));return fmt(a*b/100)+" ("+fmt(b)+"% "+tr("of ","de ")+fmt(a)+")";
 case "unit-converter":{const factors={"km-mi":.621371,"mi-km":1.60934,"kg-lb":2.20462,"lb-kg":.453592,"m-ft":3.28084,"ft-m":.3048};const u=param("b")||"km-mi";if(param("a")===""||!Number.isFinite(a))throw new Error(tr("Enter a valid value to convert.","Introduz um valor válido para converter."));if(u==="c-f")return fmt(a*1.8+32)+" °F";if(u==="f-c")return fmt((a-32)/1.8)+" °C";if(u==="c-k")return fmt(a+273.15)+" K";if(factors[u]===undefined)throw new Error(tr("Choose a supported conversion.","Escolhe uma conversão disponível."));return fmt(a*factors[u]);}
 default:throw new Error(tr("Unknown calculation.","Cálculo desconhecido."));
 }
}
function colorOperation(v){
 if(id==="rgb-to-hex")return rgbHex(param("a"),param("b"),param("c"));
 if(id==="hex-to-rgb"){const rgb=rgbChannels(v);return "rgb("+rgb.join(", ")+")\n"+tr("Red: ","Vermelho: ")+rgb[0]+"\n"+tr("Green: ","Verde: ")+rgb[1]+"\n"+tr("Blue: ","Azul: ")+rgb[2];}
 if(id==="contrast-checker"){
  const first=luminance(rgbChannels(param("a"))),second=luminance(rgbChannels(param("b")));
  const ratio=(Math.max(first,second)+.05)/(Math.min(first,second)+.05);
  const pass=value=>value?tr("Pass","Aprovado"):tr("Fail","Reprovado");
  return tr("Contrast ratio: ","Rácio de contraste: ")+ratio.toFixed(2)+":1\nWCAG AA — "+tr("normal text (4.5:1): ","texto normal (4,5:1): ")+pass(ratio>=4.5)+"\nWCAG AA — "+tr("large text (3:1): ","texto grande (3:1): ")+pass(ratio>=3)+"\nWCAG AAA — "+tr("normal text (7:1): ","texto normal (7:1): ")+pass(ratio>=7)+"\nWCAG AAA — "+tr("large text (4.5:1): ","texto grande (4,5:1): ")+pass(ratio>=4.5);
 }
 throw new Error(tr("Unknown colour operation.","Operação de cor desconhecida."));
}
function dateOperation(v){
 const firstValue=param("a")||v,secondValue=param("b")||"";
 const first=new Date(firstValue||new Date().toISOString().slice(0,10)),second=new Date(secondValue);
 if(id!=="timestamp-converter"&&Number.isNaN(first.getTime()))throw new Error(tr("Enter a valid date.","Introduz uma data válida."));
 switch(id){
 case "timestamp-converter":{const raw=param("a")||v.trim();if(!raw)throw new Error(tr("Enter a Unix timestamp in seconds or milliseconds.","Introduz um timestamp Unix em segundos ou milissegundos."));const n=Number(raw);if(!Number.isFinite(n))throw new Error(tr("Enter a valid Unix timestamp.","Introduz um timestamp Unix válido."));const date=new Date(Math.abs(n)<1e12?n*1000:n);if(Number.isNaN(date.getTime()))throw new Error(tr("Timestamp out of range.","Timestamp fora do intervalo válido."));return "ISO: "+date.toISOString()+"\n"+tr("Local: ","Local: ")+date.toLocaleString()+"\nUnix (s): "+Math.floor(date.getTime()/1000);}
 case "date-difference":if(Number.isNaN(second.getTime()))throw new Error(tr("Enter the second date.","Introduz a segunda data."));{const days=Math.abs(first-second)/86400000,start=first<=second?first:second,end=first<=second?second:first;let months=(end.getFullYear()-start.getFullYear())*12+end.getMonth()-start.getMonth();if(end.getDate()<start.getDate())months-=1;return tr("Days: ","Dias: ")+Math.floor(days)+"\n"+tr("Weeks: ","Semanas: ")+(days/7).toFixed(2)+"\n"+tr("Calendar months: ","Meses de calendário: ")+Math.max(0,months);}
 case "weekday-finder":return first.toLocaleDateString(pt?"pt-PT":"en-GB",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
 case "days-in-month":return tr("Days: ","Dias: ")+new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 case "iso-week":{const copy=new Date(Date.UTC(first.getFullYear(),first.getMonth(),first.getDate()));copy.setUTCDate(copy.getUTCDate()+4-(copy.getUTCDay()||7));const start=new Date(Date.UTC(copy.getUTCFullYear(),0,1));return tr("ISO week: ","Semana ISO: ")+Math.ceil((((copy-start)/86400000)+1)/7);}
 default:throw new Error(tr("Unknown date operation.","Operação de data desconhecida."));
 }
}
function decodeImageElement(source){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.decoding="async";
  img.onload=()=>img.naturalWidth>0&&img.naturalHeight>0?resolve(img):reject(new Error("empty_image"));
  img.onerror=()=>reject(new Error("image_decode_failed"));
  img.src=source;
 });
}
function readImageDataUrl(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("image_read_failed"));
  reader.onerror=()=>reject(new Error("image_read_failed"));
  reader.readAsDataURL(file);
 });
}
async function decodeImage(file){
 const message=tr(
  "Unable to decode this image. Choose a valid JPG, PNG or WebP file.",
  "Não foi possível descodificar esta imagem. Escolhe um ficheiro JPG, PNG ou WebP válido."
 );
 if(!file||!file.size)throw new Error(message);
 if(typeof createImageBitmap==="function"){
  try{
   const bitmap=await createImageBitmap(file);
   if(bitmap.width>0&&bitmap.height>0){
    return {img:bitmap,release:()=>{try{bitmap.close?.();}catch{}}};
   }
   try{bitmap.close?.();}catch{}
  }catch{}
 }
 let objectUrl="";
 try{
  objectUrl=URL.createObjectURL(file);
  const img=await decodeImageElement(objectUrl);
  return {img,release:()=>URL.revokeObjectURL(objectUrl)};
 }catch{
  if(objectUrl)URL.revokeObjectURL(objectUrl);
 }
 try{
  const dataUrl=await readImageDataUrl(file);
  const img=await decodeImageElement(dataUrl);
  return {img,release:()=>{}};
 }catch{
  throw new Error(message);
 }
}
function canvasBlob(canvas,mime,quality){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Could not export image.")),mime,quality));}
async function imageOperation(file){
 if(!file)throw new Error(pt?"Seleciona uma imagem.":"Choose an image.");
 if(id==="image-base64")return {text:await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error("Could not read image."));r.readAsDataURL(file);})};
 const {img,release}=await decodeImage(file);
 try{
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  if(id==="image-info")return {text:tr("Name: ","Nome: ")+file.name+"\n"+tr("Format: ","Formato: ")+(file.type||"unknown")+"\n"+tr("Dimensions: ","Dimensões: ")+w+" × "+h+" px\n"+tr("Size: ","Tamanho: ")+sizeLabel(file.size)};
  let width=w,height=h,sx=0,sy=0,sw=w,sh=h;
  if(id==="image-resizer"||id==="image-compressor"){
   const mw=Math.max(1,Number(param(id==="image-compressor"?"b":"a"))||w);
   const mh=Math.max(1,Number(param(id==="image-compressor"?"c":"b"))||h);
   const ratio=Math.min(1,mw/w,mh/h);
   width=Math.max(1,Math.round(w*ratio));height=Math.max(1,Math.round(h*ratio));
  }
  if(id==="image-cropper"){
   const ratioValue=param("c");
   if(ratioValue&&ratioValue!=="custom"){
    const [ratioWidth,ratioHeight]=ratioValue.split(":").map(Number);
    const targetRatio=ratioWidth/ratioHeight,sourceRatio=w/h;
    if(sourceRatio>targetRatio){sh=h;sw=Math.max(1,Math.round(h*targetRatio));sx=Math.floor((w-sw)/2);}
    else{sw=w;sh=Math.max(1,Math.round(w/targetRatio));sy=Math.floor((h-sh)/2);}
    width=sw;height=sh;
   }else{
    width=Math.max(1,Math.min(w,Number(param("a"))||Math.round(w*.75)));
    height=Math.max(1,Math.min(h,Number(param("b"))||Math.round(h*.75)));
    sw=width;sh=height;sx=Math.floor((w-width)/2);sy=Math.floor((h-height)/2);
   }
  }
  const angle=id==="image-rotate"?(Number(param("a"))||90):0;
  if(Math.abs(angle)%180===90){const temporary=width;width=height;height=temporary;}
  const mime=kind==="image"&&!["image-info","image-base64"].includes(id)?($("[data-format]")?.value||"image/webp"):(file.type==="image/png"?"image/png":"image/webp");
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error(tr("Canvas is unavailable.","O canvas não está disponível."));
  if(mime==="image/jpeg"){ctx.fillStyle="#FFFFFF";ctx.fillRect(0,0,width,height);}
  if(id==="image-grayscale")ctx.filter="grayscale(1)";
  if(id==="image-invert")ctx.filter="invert(1)";
  if(id==="image-rotate"){ctx.translate(width/2,height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(img,-w/2,-h/2,w,h);}
  else if(id==="image-flip"){
   const direction=param("a")||"horizontal";
   const flipX=direction==="horizontal"||direction==="both",flipY=direction==="vertical"||direction==="both";
   ctx.translate(flipX?width:0,flipY?height:0);ctx.scale(flipX?-1:1,flipY?-1:1);ctx.drawImage(img,0,0,width,height);
  }else if(id==="image-cropper")ctx.drawImage(img,sx,sy,sw,sh,0,0,width,height);
  else ctx.drawImage(img,0,0,width,height);
  if(id==="image-watermark"){
   const text=param("a")||"Nexauren",position=param("b")||"bottom-right",colour=param("c")||"#FFFFFF";
   const opacity=Math.max(5,Math.min(100,Number(param("d"))||82))/100;
   const sizePercent=Math.max(2,Math.min(15,Number(param("e"))||5));
   const margin=Math.max(12,Math.round(Math.min(width,height)*.025));
   ctx.filter="none";ctx.globalAlpha=opacity;
   ctx.font="bold "+Math.max(12,Math.round(Math.min(width,height)*sizePercent/100))+"px sans-serif";
   ctx.lineWidth=Math.max(1,Math.round(width/500));ctx.strokeStyle="rgba(0,0,0,.6)";ctx.fillStyle=colour;
   const horizontal=position.endsWith("left")?"left":position.endsWith("right")?"right":"center";
   const vertical=position.startsWith("top")?"top":position.startsWith("middle")||position==="center"?"middle":"bottom";
   ctx.textAlign=horizontal;ctx.textBaseline=vertical;
   const x=horizontal==="left"?margin:horizontal==="right"?width-margin:width/2;
   const y=vertical==="top"?margin:vertical==="bottom"?height-margin:height/2;
   ctx.strokeText(text,x,y,Math.max(40,width-margin*2));ctx.fillText(text,x,y,Math.max(40,width-margin*2));ctx.globalAlpha=1;
  }
  const quality=["image-compressor","image-resizer"].includes(id)?Math.max(.1,Math.min(1,(Number(param(id==="image-compressor"?"a":"c"))||80)/100)):.86;
  const blob=await canvasBlob(canvas,mime,quality),ext=mime==="image/jpeg"?"jpg":mime==="image/png"?"png":"webp";
  return {text:tr("Image processed: ","Imagem processada: ")+width+" × "+height+" px\n"+tr("Format: ","Formato: ")+mime.replace("image/","").toUpperCase()+"\n"+tr("Original: ","Original: ")+sizeLabel(file.size)+"\n"+tr("Output: ","Resultado: ")+sizeLabel(blob.size),blob,name:file.name.replace(/\.[^.]+$/,"")+"-nexauren."+ext};
 }finally{release?.();}
}
function loadLocalLibrary(src,globalName){
 if(window[globalName])return Promise.resolve(window[globalName]);
 return new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src=src;
  script.async=true;
  script.onload=()=>window[globalName]?resolve(window[globalName]):reject(new Error("The "+globalName+" library did not initialise."));
  script.onerror=()=>reject(new Error("Could not load the local "+globalName+" library."));
  document.head.append(script);
 });
}
async function loadPdf(){
 if(window.PDFLib)return window.PDFLib;
 return loadLocalLibrary("/vendor/pdf-lib.min.js","PDFLib");
}
async function loadPdfRenderer(){
 if(window.NexaurenPdfjs)return window.NexaurenPdfjs;
 const pdfjs=await import("/vendor/pdf.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="/vendor/pdf.worker.mjs";
 window.NexaurenPdfjs=pdfjs;
 return pdfjs;
}
async function compressPdf(file){
 const accepted=window.confirm(tr(
  "This compression rebuilds each page as a JPEG image. Text will no longer be selectable and links, forms and annotations will be removed. Your original PDF will not be changed. Continue?",
  "Esta compressão reconstrói cada página como imagem JPEG. O texto deixará de ser seleccionável e as ligações, formulários e anotações serão removidos. O PDF original não será alterado. Continuar?"
 ));
 if(!accepted)throw new Error(tr("Compression cancelled. Your original PDF is unchanged.","Compressão cancelada. O PDF original não foi alterado."));

 const [PDFLib,pdfjs]=await Promise.all([loadPdf(),loadPdfRenderer()]);
 const buffer=await file.arrayBuffer();
 const source=await pdfjs.getDocument({
  data:new Uint8Array(buffer),
  isEvalSupported:false,
  useWorkerFetch:false
 }).promise;

 if(source.numPages>100){
  await source.destroy();
  throw new Error(tr("This tool supports up to 100 pages per compression job.","Esta ferramenta suporta até 100 páginas por operação de compressão."));
 }

 const qualityValue=Number(param("a"))||65;
 const scaleValue=Number(param("b"))||1.4;
 const quality=Math.max(.4,Math.min(.9,qualityValue/100));
 const scale=Math.max(.8,Math.min(2,scaleValue));
 const output=await PDFLib.PDFDocument.create();

 try{
  for(let number=1;number<=source.numPages;number++){
   const page=await source.getPage(number);
   const originalViewport=page.getViewport({scale:1});
   const viewport=page.getViewport({scale});
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.ceil(viewport.width));
   canvas.height=Math.max(1,Math.ceil(viewport.height));
   const context=canvas.getContext("2d",{alpha:false});
   if(!context)throw new Error(tr("Canvas is unavailable in this browser.","O canvas não está disponível neste navegador."));
   context.fillStyle="#FFFFFF";
   context.fillRect(0,0,canvas.width,canvas.height);

   await page.render({
    canvasContext:context,
    viewport,
    background:"#FFFFFF"
   }).promise;

   const jpeg=await canvasBlob(canvas,"image/jpeg",quality);
   const image=await output.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
   const outputPage=output.addPage([originalViewport.width,originalViewport.height]);
   outputPage.drawImage(image,{
    x:0,y:0,
    width:originalViewport.width,
    height:originalViewport.height
   });

   canvas.width=0;
   canvas.height=0;
   page.cleanup?.();
   progress(
    28+Math.round(number/source.numPages*62),
    tr("Compressing page ","A comprimir a página ")+number+"/"+source.numPages+"…"
   );
  }

  const bytes=await output.save({useObjectStreams:true});
  const saving=Math.round((1-bytes.length/file.size)*100);
  if(bytes.length>=file.size){
   throw new Error(tr(
    "This PDF did not become smaller with the selected quality. Try a lower JPEG quality or resolution. The original file is unchanged.",
    "Este PDF não ficou mais pequeno com a qualidade seleccionada. Experimenta reduzir a qualidade JPEG ou a resolução. O ficheiro original não foi alterado."
   ));
  }

  return {
   text:tr("PDF compressed: ","PDF comprimido: ")+sizeLabel(file.size)+" → "+sizeLabel(bytes.length)+
    " ("+saving+"% "+tr("smaller","mais pequeno")+")\n"+
    tr("Pages: ","Páginas: ")+source.numPages+"\\n"+
    tr("Image quality: ","Qualidade de imagem: ")+Math.round(quality*100)+"%\\n"+
    tr("Important: text is not selectable in this compressed copy.","Importante: o texto não é seleccionável nesta cópia comprimida."),
   blob:new Blob([bytes],{type:"application/pdf"}),
   name:file.name.replace(/\.pdf$/i,"")+"-compressed.pdf"
  };
 }finally{
  await source.destroy().catch(()=>{});
 }
}
async function pdfOperation(files){
 if(!files.length)throw new Error(pt?"Seleciona um PDF.":"Choose a PDF.");
 if(id==="pdf-compressor")return compressPdf(files[0]);
 const {PDFDocument,degrees}=await loadPdf();
 if(id==="pdf-merger"){
  if(files.length<2)throw new Error(pt?"Seleciona pelo menos dois PDFs.":"Choose at least two PDFs.");
  const merged=await PDFDocument.create();
  for(const file of files){const source=await PDFDocument.load(await file.arrayBuffer());const pages=await merged.copyPages(source,source.getPageIndices());pages.forEach(p=>merged.addPage(p));}
  const bytes=await merged.save({useObjectStreams:true});return {text:tr("Merged ","Unidos ")+files.length+" PDFs.\n"+tr("Pages: ","Páginas: ")+merged.getPageCount()+"\n"+tr("Size: ","Tamanho: ")+sizeLabel(bytes.length),blob:new Blob([bytes],{type:"application/pdf"}),name:"nexauren-merged.pdf"};
 }
 const file=files[0],doc=await PDFDocument.load(await file.arrayBuffer()),pages=doc.getPages(),total=pages.length;
 if(id==="pdf-page-count")return {text:tr("Pages: ","Páginas: ")+total+"\n"+tr("Size: ","Tamanho: ")+sizeLabel(file.size)+"\n"+tr("Title: ","Título: ")+(doc.getTitle()||"—")+"\n"+tr("Author: ","Autor: ")+(doc.getAuthor()||"—")};
 if(id==="pdf-info"){
  const report={pageCount:total,title:doc.getTitle(),author:doc.getAuthor(),subject:doc.getSubject(),creator:doc.getCreator(),producer:doc.getProducer(),keywords:doc.getKeywords(),dimensions:pages.map(page=>page.getSize())};
  const format=$("[data-report-format]")?.value||"json";
  const json=JSON.stringify(report,null,2);
  const headers=["page","width","height","title","author","subject","creator","producer","keywords"];
  const quote=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
  const csv=[headers.map(quote).join(","),...pages.map((page,index)=>{const size=page.getSize();return [index+1,size.width,size.height,report.title,report.author,report.subject,report.creator,report.producer,(report.keywords||[]).join(";")].map(quote).join(",");})].join("\r\n");
  const content=format==="csv"?csv:json;
  const mime=format==="csv"?"text/csv;charset=utf-8":"application/json;charset=utf-8";
  const extension=format==="csv"?"csv":"json";
  return {text:content,blob:new Blob([content],{type:mime}),name:file.name.replace(/\.pdf$/i,"")+"-report."+extension};
 }
 if(id==="pdf-metadata")return {text:JSON.stringify({pageCount:total,title:doc.getTitle(),author:doc.getAuthor(),subject:doc.getSubject(),creator:doc.getCreator(),producer:doc.getProducer(),keywords:doc.getKeywords(),dimensions:pages.map(page=>page.getSize())},null,2)};
 let out=doc;
 if(id==="pdf-reorder-pages"){
  const indices=parsePageSequence(param("a")||Array.from({length:total},(_,index)=>String(index+1)).join(","),total);
  const reordered=await PDFDocument.create();
  const selected=await reordered.copyPages(doc,indices);
  selected.forEach(page=>reordered.addPage(page));
  out=reordered;
 }else if(["pdf-split","pdf-splitter","pdf-remove-pages"].includes(id)){
  let indices;
  if(id==="pdf-splitter"){
   const shortcut=param("b")||"custom";
   if(shortcut==="all")indices=Array.from({length:total},(_,index)=>index);
   else if(shortcut==="even")indices=Array.from({length:total},(_,index)=>index).filter(index=>(index+1)%2===0);
   else if(shortcut==="odd")indices=Array.from({length:total},(_,index)=>index).filter(index=>(index+1)%2===1);
   else if(shortcut==="first")indices=[0];
   else if(shortcut==="last")indices=[total-1];
   else indices=parseRanges(param("a")||"1-"+total,total);
  }else indices=parseRanges(param("a")||"1-"+total,total);
  if(!indices.length)throw new Error(tr("No pages matched the selected option.","Nenhuma página corresponde à opção seleccionada."));
  if(id==="pdf-remove-pages"){if(indices.length>=total)throw new Error(tr("You cannot remove every page.","Não podes remover todas as páginas."));for(const index of [...indices].sort((a,b)=>b-a))doc.removePage(index);}
  else {const newDoc=await PDFDocument.create();const selected=await newDoc.copyPages(doc,indices);selected.forEach(page=>newDoc.addPage(page));out=newDoc;}
 }else if(id==="pdf-rotate"){pages.forEach(page=>page.setRotation(degrees((page.getRotation().angle+90)%360)));}
 else if(id==="pdf-rotator"){
  const angle=Math.max(90,Math.min(270,Number(param("a"))||90));
  const indices=param("b")?parseRanges(param("b"),total):Array.from({length:total},(_,index)=>index);
  indices.forEach(index=>{const page=pages[index];page.setRotation(degrees((page.getRotation().angle+angle)%360));});
 }
 else if(id==="pdf-duplicate-page"){const index=Math.max(1,Number(param("a"))||1)-1;if(index>=total)throw new Error(tr("Page does not exist.","A página indicada não existe."));const copied=await doc.copyPages(doc,[index]);doc.insertPage(index+1,copied[0]);}
 else if(id==="pdf-clean-metadata"){doc.setTitle("");doc.setAuthor("");doc.setSubject("");doc.setKeywords([]);doc.setCreator("");doc.setProducer("");}
 const bytes=await out.save({useObjectStreams:true});
 return {text:tr("Processing complete.\n","Processamento concluído.\n")+tr("Pages: ","Páginas: ")+out.getPageCount()+"\n"+tr("Original: ","Original: ")+sizeLabel(file.size)+"\n"+tr("Output: ","Resultado: ")+sizeLabel(bytes.length),blob:new Blob([bytes],{type:"application/pdf"}),name:file.name.replace(/\.pdf$/i,"")+"-nexauren.pdf"};
}
function encodeWav(channels,rate){
 const length=channels[0].length,buffer=new ArrayBuffer(44+length*channels.length*2),view=new DataView(buffer);
 const write=(offset,string)=>{for(let i=0;i<string.length;i++)view.setUint8(offset+i,string.charCodeAt(i));};
 write(0,"RIFF");view.setUint32(4,36+length*channels.length*2,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels.length,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels.length*2,true);view.setUint16(32,channels.length*2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,length*channels.length*2,true);
 let offset=44;for(let i=0;i<length;i++)for(const channel of channels){const sample=Math.max(-1,Math.min(1,channel[i]));view.setInt16(offset,sample<0?sample*32768:sample*32767,true);offset+=2;}
 return new Blob([buffer],{type:"audio/wav"});
}
async function audioOperation(file){
 if(!file)throw new Error(pt?"Seleciona um áudio.":"Choose an audio file.");
 const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)throw new Error(tr("Web Audio is not supported in this browser.","O processamento de áudio não é suportado neste navegador."));
 const context=new Ctx();let source;
 try{source=await context.decodeAudioData(await file.arrayBuffer());}finally{await context.close();}
 if(id==="audio-info")return {text:tr("Duration: ","Duração: ")+source.duration.toFixed(2)+" "+tr("seconds","segundos")+"\n"+tr("Channels: ","Canais: ")+source.numberOfChannels+"\n"+tr("Sample rate: ","Frequência de amostragem: ")+source.sampleRate+" Hz\n"+tr("Samples: ","Amostras: ")+source.length};
 let start=0,end=source.length;
 if(id==="audio-cutter"){start=Math.max(0,Math.floor((Number(param("a"))||0)*source.sampleRate));const endSeconds=Number(param("b"))||source.duration;end=Math.min(source.length,Math.floor(endSeconds*source.sampleRate));if(end<=start)throw new Error(tr("The selected audio interval is empty.","O intervalo de áudio seleccionado está vazio."));}
 if(id==="audio-trim-silence"){let first=end,last=0;for(let c=0;c<source.numberOfChannels;c++){const ch=source.getChannelData(c);for(let i=0;i<ch.length;i++)if(Math.abs(ch[i])>.012){first=Math.min(first,i);last=Math.max(last,i);}}start=Math.max(0,first-Math.floor(source.sampleRate*.03));end=Math.min(source.length,last+Math.floor(source.sampleRate*.03));if(end<=start)throw new Error(tr("No audible section was detected.","Não foi detectada uma parte audível."));}
 let channels=Array.from({length:source.numberOfChannels},(_,i)=>new Float32Array(source.getChannelData(i).slice(start,end)));
 if(id==="audio-volume"){const gain=Math.pow(10,Number(param("a"))/20);channels=channels.map(ch=>Float32Array.from(ch,x=>Math.max(-1,Math.min(1,x*gain))));}
 if(id==="audio-normalizer"){let peak=0;channels.forEach(ch=>ch.forEach(x=>peak=Math.max(peak,Math.abs(x))));const factor=peak?Math.min(8,.891/peak):1;channels=channels.map(ch=>Float32Array.from(ch,x=>x*factor));}
 if(id==="audio-fade-in"||id==="audio-fade-out")channels=channels.map(ch=>Float32Array.from(ch,(x,i)=>{const r=ch.length>1?i/(ch.length-1):1;return x*(id==="audio-fade-in"?Math.min(1,r*8):Math.min(1,(1-r)*8));}));
 if(id==="audio-reverse")channels=channels.map(ch=>ch.reverse());
 if(id==="audio-speed"){const speed=Math.max(.5,Math.min(2,Number(param("a"))||1.25));channels=channels.map(ch=>{const len=Math.max(1,Math.floor(ch.length/speed)),out=new Float32Array(len);for(let i=0;i<len;i++){const p=i*speed,lo=Math.floor(p),hi=Math.min(ch.length-1,lo+1),mix=p-lo;out[i]=ch[lo]*(1-mix)+ch[hi]*mix;}return out;});}
 const wav=encodeWav(channels,source.sampleRate),duration=channels[0].length/source.sampleRate;
 return {text:tr("Audio processed successfully.\n","Áudio processado com sucesso.\n")+tr("Duration: ","Duração: ")+duration.toFixed(2)+" s\n"+tr("Format: ","Formato: ")+"WAV PCM 16-bit\n"+tr("Output size: ","Tamanho final: ")+sizeLabel(wav.size),blob:wav,name:file.name.replace(/\.[^.]+$/,"")+"-nexauren.wav"};
}
async function run(){
 if(busy)return;busy=true;
 const button=$(".run-button");button.disabled=true;
 error.hidden=true;result("",null);progress(8,pt?"A preparar o processamento…":"Preparing processing…");
 try{
  const files=fileInput?[...fileInput.files]:[];
  if(fileInput&&files.some(f=>f.size>60*1048576))throw new Error(tr("Each file must be no larger than 60 MB.","Cada ficheiro deve ter no máximo 60 MB."));
  progress(25,pt?"A iniciar o motor…":"Starting the engine…");
  let output;
  if(kind==="image")output=await imageOperation(files[0]);
  else if(kind==="pdf")output=await pdfOperation(files);
  else if(kind==="audio")output=await audioOperation(files[0]);
  else {const v=textInput?.value||"";if(!v.trim()&& !["uuid-generator","password-generator","random-number-generator","lorem-generator","rgb-to-hex","percentage-calculator","unit-converter","date-difference","contrast-checker","weekday-finder","days-in-month","iso-week","timestamp-converter"].includes(id))throw new Error(pt?"Preenche primeiro os dados de entrada.":"Enter the input data first.");if(kind==="calculators")output={text:calculator(v)};else if(kind==="colors")output={text:colorOperation(v)};else if(kind==="dates")output={text:dateOperation(v)};else output={text:await textOperation(v)};}
  progress(100,pt?"Concluído no teu dispositivo.":"Completed on your device.");
  result(output.text||"",output.blob||null,output.name||"nexauren-result");
  if(window.NexaurenAccount?.recordActivity)window.NexaurenAccount.recordActivity({id,title:document.querySelector("h1")?.textContent||id,kind:"tool",href:location.pathname});
 }catch(err){showError(err instanceof Error?err.message:"Processing failed. Check the input and retry.");progress(0,pt?"Verifica os dados e tenta novamente.":"Check your input and try again.");}
 finally{busy=false;button.disabled=false;}
}
form?.addEventListener("submit",event=>{event.preventDefault();run();});
function updateSelectedFiles(){
 const files=[...(fileInput?.files||[])];
 if(fileName)fileName.textContent=files.length?files.map(file=>file.name+" ("+sizeLabel(file.size)+")").join(", "):(pt?"Seleciona ou arrasta o ficheiro":"Choose or drop your file");
 result("",null);
 error.hidden=true;
}
fileInput?.addEventListener("change",updateSelectedFiles);
const uploadPanel=fileInput?.closest(".upload-panel");
if(uploadPanel&&fileInput){
 const validDroppedFiles=files=>files.filter(file=>{
  if(kind==="image")return file.type.startsWith("image/");
  if(kind==="pdf")return file.type==="application/pdf"||/\.pdf$/i.test(file.name);
  if(kind==="audio")return file.type.startsWith("audio/")||/\.(wav|mp3|m4a|ogg|aac|flac|opus)$/i.test(file.name);
  return true;
 });
 ["dragenter","dragover"].forEach(type=>uploadPanel.addEventListener(type,event=>{
  event.preventDefault();
  event.stopPropagation();
  uploadPanel.classList.add("is-dragging");
 }));
 ["dragleave","dragend"].forEach(type=>uploadPanel.addEventListener(type,event=>{
  event.preventDefault();
  event.stopPropagation();
  if(!uploadPanel.contains(event.relatedTarget))uploadPanel.classList.remove("is-dragging");
 }));
 uploadPanel.addEventListener("drop",event=>{
  event.preventDefault();
  event.stopPropagation();
  uploadPanel.classList.remove("is-dragging");
  const dropped=validDroppedFiles([...(event.dataTransfer?.files||[])]);
  const selected=fileInput.multiple?dropped:dropped.slice(0,1);
  if(!selected.length){
   showError(tr("Choose a supported file for this tool.","Escolhe um ficheiro compatível com esta ferramenta."));
   return;
  }
  if(selected.some(file=>file.size>60*1048576)){
   showError(tr("Each file must be no larger than 60 MB.","Cada ficheiro deve ter no máximo 60 MB."));
   return;
  }
  try{
   const transfer=new DataTransfer();
   selected.forEach(file=>transfer.items.add(file));
   fileInput.files=transfer.files;
   fileInput.dispatchEvent(new Event("change",{bubbles:true}));
  }catch{
   showError(tr("This browser could not accept the dropped files. Use the Choose file button instead.","Este navegador não aceitou os ficheiros arrastados. Usa o botão Escolher ficheiro."));
  }
 });
}
copy?.addEventListener("click",async()=>{
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(currentText);
  else{
   const field=document.createElement("textarea");field.value=currentText;field.setAttribute("readonly","");
   field.style.position="fixed";field.style.opacity="0";field.style.left="-9999px";
   document.body.append(field);field.select();
   const copied=document.execCommand("copy");field.remove();
   if(!copied)throw new Error("Copy command unavailable");
  }
  copy.textContent=pt?"Copiado":"Copied";
  setTimeout(()=>copy.textContent=pt?"Copiar resultado":"Copy result",1100);
 }catch{showError(pt?"Não foi possível copiar.":"Could not copy the result.");}
});
$("[data-reset]")?.addEventListener("click",()=>{form.reset();if(fileName)fileName.textContent=pt?"Seleciona ou arrasta o ficheiro":"Choose or drop your file";result("",null);error.hidden=true;progress(0,pt?"Pronto para começar":"Ready to start");});
})();