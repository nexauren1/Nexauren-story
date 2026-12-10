function loadGlobal(src,name){
 if(window[name])return Promise.resolve(window[name]);
 return new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src=src;script.async=true;
  script.onload=()=>window[name]?resolve(window[name]):reject(new Error(name+" failed to initialise."));
  script.onerror=()=>reject(new Error("Could not load "+name+"."));
  document.head.append(script);
 });
}
async function imagePixels(file){
 let bitmap;
 try{if(typeof createImageBitmap==="function")bitmap=await createImageBitmap(file);}catch{}
 if(!bitmap){
  const source=await new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Could not read image."));reader.readAsDataURL(file);
  });
  bitmap=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Could not decode image."));img.src=source;});
 }
 const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;
 if(!width||!height){bitmap.close?.();throw new Error("Invalid image dimensions.");}
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
 const context=canvas.getContext("2d",{willReadFrequently:true});
 context.drawImage(bitmap,0,0);bitmap.close?.();
 return context.getImageData(0,0,width,height);
}
function escapeWifi(value){return String(value).replace(/([\\;,:"])/g,"\\$1");}
export async function runQrTool(id,file,text,param,language="en",progress=()=>{}){
 const pt=language==="pt",t=(en,ptText)=>pt?ptText:en;
 if(!["qr-code-generator","qr-code-scanner","wifi-qr-code-generator"].includes(id))throw new Error("Unknown QR operation.");
 if(id==="qr-code-scanner"){
  if(!file)throw new Error(t("Choose an image or open the camera.","Escolhe uma imagem ou abre a câmara."));
  const data=await imagePixels(file);
  const jsQR=await loadGlobal("/vendor/jsQR.js","jsQR");
  const decoded=jsQR(data.data,data.width,data.height,{inversionAttempts:"attemptBoth"});
  if(!decoded)throw new Error(t("No QR code was detected in this image.","Não foi detectado nenhum QR Code nesta imagem."));
  return {text:t("QR code content:\n","Conteúdo do QR Code:\n")+decoded.data};
 }
 let contents="";
 if(id==="wifi-qr-code-generator"){
  const ssid=param("a");if(!ssid)throw new Error(t("Enter your Wi-Fi network name.","Introduz o nome da rede Wi-Fi."));
  const security=param("c")||"WPA";
  const password=param("b");
  contents="WIFI:T:"+security+";S:"+escapeWifi(ssid)+";P:"+escapeWifi(password)+";H:"+(param("d")==="true"?"true":"false")+";;";
 }else{
  contents=String(text||"").trim();
  if(!contents)throw new Error(t("Enter the content for your QR code.","Introduz o conteúdo do QR Code."));
  const type=param("a")||"url";
  if(type==="email"&&!contents.startsWith("mailto:"))contents="mailto:"+contents;
  if(type==="phone"&&!contents.startsWith("tel:"))contents="tel:"+contents;
  if(type==="url"&&!/^https?:\/\//i.test(contents)&&!contents.includes(":"))contents="https://"+contents;
 }
 progress(55,t("Generating QR code…","A gerar o QR Code…"));
 const QRCode=await loadGlobal("/vendor/qrcode.min.js","QRCode");
 const size=Math.max(256,Math.min(1200,Number(param("b"))||640));
 const url=await QRCode.toDataURL(contents,{width:size,margin:2,errorCorrectionLevel:"H",color:{dark:"#174D3A",light:"#FFFFFF"}});
 const response=await fetch(url);
 const blob=await response.blob();
 return {text:t("QR code created successfully.","QR Code criado com sucesso.")+"\n"+t("Size: ","Tamanho: ")+size+" × "+size+" px",blob,name:"nexauren-qr-code.png",preview:true};
}
export async function startQrCamera(video,onFound,onError){
 if(!navigator.mediaDevices?.getUserMedia)throw new Error("Camera access is not available in this browser.");
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
 video.srcObject=stream;
 await video.play();
 const jsQR=await loadGlobal("/vendor/jsQR.js","jsQR");
 const canvas=document.createElement("canvas"),context=canvas.getContext("2d",{willReadFrequently:true});
 let stopped=false,frame=0;
 const stop=()=>{
  stopped=true;
  if(frame)cancelAnimationFrame(frame);
  stream.getTracks().forEach(track=>track.stop());
  video.srcObject=null;
 };
 const scan=()=>{
  if(stopped)return;
  if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
   canvas.width=video.videoWidth;canvas.height=video.videoHeight;
   context.drawImage(video,0,0,canvas.width,canvas.height);
   const decoded=jsQR(context.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{inversionAttempts:"attemptBoth"});
   if(decoded){stop();onFound(decoded.data);return;}
  }
  frame=requestAnimationFrame(scan);
 };
 frame=requestAnimationFrame(scan);
 return stop;
}
