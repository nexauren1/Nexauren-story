(() => {
"use strict";
const main=document.querySelector("main[data-tool-id]");
if(!main)return;
const id=main.dataset.toolId,kind=main.dataset.toolKind;
const $=selector=>main.querySelector(selector);
const form=$("[data-tool-form]"),fileInput=$("[data-file]"),fileName=$("[data-file-name]");
const output=$("[data-tool-output]"),empty=$("[data-result-empty]"),error=$("[data-tool-error]");
const downloadRow=$("[data-download-row]"),download=$("[data-download]"),copy=$("[data-copy]");
const preview=$("[data-result-preview]"),previewImage=$("[data-result-image]");
const textInput=$("[data-main-input]");
const pt=document.documentElement.lang==="pt-PT";
const tr=(en,ptText)=>pt?ptText:en;
const param=key=>{
 const field=main.querySelector('[data-param="'+key+'"]');
 if(!field)return "";
 return field.type==="checkbox"?(field.checked?"true":""):String(field.value??"").trim();
};
const sizeLabel=bytes=>bytes<1048576?(bytes/1024).toFixed(1)+" KB":(bytes/1048576).toFixed(2)+" MB";
let currentText="",currentUrl="",busy=false,stopCamera=null;
function progress(value,label){
 const number=Math.max(0,Math.min(100,Math.round(value)));
 const labelNode=$("[data-progress-label]"),valueNode=$("[data-progress-value]");
 const bar=$("[data-progress-bar]"),badge=$("[data-result-badge]");
 if(labelNode)labelNode.textContent=label||tr("Processing…","A processar…");
 if(valueNode)valueNode.textContent=number+"%";
 if(bar)bar.style.width=number+"%";
 if(badge)badge.textContent=number>=100?tr("Complete","Concluído"):number>0?tr("Working","A trabalhar"):tr("Ready","Pronto");
 main.classList.toggle("engine-busy",number>0&&number<100);
}
function clearResult(){
 currentText="";
 output.textContent="";
 output.hidden=true;
 empty.hidden=false;
 downloadRow.hidden=true;
 preview.hidden=true;
 previewImage?.removeAttribute("src");
 if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl="";}
 if(copy)copy.disabled=true;
}
function setResult(result){
 currentText=String(result.text||"");
 output.textContent=currentText;
 output.hidden=!currentText;
 empty.hidden=Boolean(currentText||result.blob);
 if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl="";}
 if(result.blob){
  currentUrl=URL.createObjectURL(result.blob);
  download.href=currentUrl;
  download.download=result.name||"nexauren-result";
  downloadRow.hidden=false;
 }else downloadRow.hidden=true;
 if(result.preview&&result.blob&&previewImage){
  previewImage.src=currentUrl;
  preview.hidden=false;
 }else if(preview)preview.hidden=true;
 if(copy)copy.disabled=!currentText;
 error.hidden=true;
}
function showError(message){
 error.textContent=message;
 error.hidden=false;
}
function updateFileLabel(){
 const files=[...(fileInput?.files||[])];
 if(fileName)fileName.textContent=files.length?files.map(file=>file.name+" ("+sizeLabel(file.size)+")").join(", "):tr("Choose or drop files","Escolher ou arrastar ficheiros");
}
async function run(){
 if(busy)return;
 busy=true;
 const button=$(".run-button");if(button)button.disabled=true;
 clearResult();error.hidden=true;
 progress(7,tr("Preparing local engines…","A preparar os motores locais…"));
 try{
  const files=[...(fileInput?.files||[])];
  if(files.some(file=>file.size>100*1048576))throw new Error(tr("Each file must be smaller than 100 MB.","Cada ficheiro deve ter menos de 100 MB."));
  let result;
  const report=(value,label)=>progress(value,label);
  if(kind==="image"){
   const engine=await import("/engines/image-engine.js");
   result=await engine.runImageTool(id,files[0],param,report,pt?"pt":"en");
  }else if(kind==="pdf"){
   const engine=await import("/engines/pdf-engine.js");
   result=await engine.runPdfTool(id,files,param,report,pt?"pt":"en");
  }else if(kind==="qr"){
   const engine=await import("/engines/qr-engine.js");
   result=await engine.runQrTool(id,files[0],textInput?.value||"",param,pt?"pt":"en",report);
  }else if(kind==="audio"){
   const engine=await import("/engines/audio-engine.js");
   result=await engine.runAudioTool(id,files[0],param,report,pt?"pt":"en");
  }else{
   const engine=await import("/engines/text-engine.js");
   result=engine.runTextTool(id,textInput?.value||"",param,pt?"pt":"en");
   if(!result){
    const restored=await import("/engines/restored-tools-engine.js");
    result=await restored.runRestoredTool(id,textInput?.value||"",param,pt?"pt":"en");
   }
   if(!result)throw new Error(tr("This tool is not available yet.","Esta ferramenta ainda não está disponível."));
  }
  progress(100,tr("Completed on your device.","Concluído no teu dispositivo."));
  setResult(result);
  if(typeof window.gtag==="function")window.gtag("event","tool_run",{tool_id:id,tool_category:kind,page_path:location.pathname});
  if(window.NexaurenAccount?.recordActivity){
   window.NexaurenAccount.recordActivity({id,title:document.querySelector("h1")?.textContent||id,kind:"tool",href:location.pathname});
  }
 }catch(caught){
  showError(caught instanceof Error?caught.message:tr("Processing failed. Check the input and try again.","O processamento falhou. Verifica os dados e tenta novamente."));
  progress(0,tr("Check the input and try again.","Verifica os dados e tenta novamente."));
 }finally{
  busy=false;if(button)button.disabled=false;
 }
}
form?.addEventListener("submit",event=>{event.preventDefault();run();});
fileInput?.addEventListener("change",()=>{updateFileLabel();clearResult();error.hidden=true;});
const dropzone=fileInput?.closest(".studio-dropzone");
if(dropzone&&fileInput){
 ["dragenter","dragover"].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();dropzone.classList.add("is-dragging");}));
 ["dragleave","dragend"].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();if(!dropzone.contains(event.relatedTarget))dropzone.classList.remove("is-dragging");}));
 dropzone.addEventListener("drop",event=>{
  event.preventDefault();dropzone.classList.remove("is-dragging");
  const accepted=[...(event.dataTransfer?.files||[])].filter(file=>{
   if(kind==="audio")return file.type.startsWith("audio/")||/\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i.test(file.name);
   if(kind==="image"||id==="qr-code-scanner"||id==="jpg-to-pdf")return file.type.startsWith("image/")||/\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
   return file.type==="application/pdf"||/\.pdf$/i.test(file.name);
  });
  if(!accepted.length){showError(tr("Choose a supported file.","Escolhe um ficheiro compatível."));return;}
  try{
   const transfer=new DataTransfer();
   (fileInput.multiple?accepted:accepted.slice(0,1)).forEach(file=>transfer.items.add(file));
   fileInput.files=transfer.files;
   fileInput.dispatchEvent(new Event("change",{bubbles:true}));
  }catch{showError(tr("This browser could not accept dropped files. Use Choose file instead.","Este navegador não aceitou os ficheiros arrastados. Usa Escolher ficheiro."));}
 });
}
$("[data-camera-start]")?.addEventListener("click",async()=>{
 const stage=$("[data-camera-stage]");
 const video=document.createElement("video");
 video.className="studio-camera";video.autoplay=true;video.playsInline=true;video.muted=true;
 const label=document.createElement("p");
 label.textContent=tr("Point the camera at a QR code…","Aponta a câmara para um QR Code…");
 stage.replaceChildren(video,label);stage.hidden=false;
 try{
  const engine=await import("/engines/qr-engine.js");
  stopCamera=await engine.startQrCamera(video,content=>{
   stopCamera=null;stage.hidden=true;
   progress(100,tr("QR code detected.","QR Code detectado."));
   setResult({text:tr("QR code content:\n","Conteúdo do QR Code:\n")+content});
  });
 }catch(caught){stage.hidden=true;showError(caught.message||tr("Camera could not be started.","Não foi possível abrir a câmara."));}
});
copy?.addEventListener("click",async()=>{
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(currentText);
  else{
   const field=document.createElement("textarea");field.value=currentText;field.setAttribute("readonly","");
   field.style.position="fixed";field.style.opacity="0";document.body.append(field);field.select();
   const copied=document.execCommand("copy");field.remove();if(!copied)throw new Error("Copy failed.");
  }
  copy.textContent=tr("Copied","Copiado");
 }catch{showError(tr("Could not copy the result.","Não foi possível copiar o resultado."));}
});
$("[data-reset]")?.addEventListener("click",()=>{
 if(stopCamera){stopCamera();stopCamera=null;}
 form?.reset();if(fileInput)fileInput.value="";
 updateFileLabel();clearResult();error.hidden=true;progress(0,tr("Ready","Pronto"));
 if(copy){copy.disabled=true;copy.textContent=tr("Copy result","Copiar resultado");}
});
window.addEventListener("pagehide",()=>{if(stopCamera)stopCamera();});
updateFileLabel();
progress(0,tr("Ready","Pronto"));
})();