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
 if(!["qr-code-generator","qr-code-scanner","wifi-qr-code-generator","qr-whatsapp-generator","qr-email-generator","qr-vcard-generator","qr-location-generator","bulk-qr-code-generator"].includes(id))throw new Error("Unknown QR operation.");
 if(id==="qr-code-scanner"){
  if(!file)throw new Error(t("Choose an image or open the camera.","Escolhe uma imagem ou abre a câmara."));
  const data=await imagePixels(file);
  const jsQR=await loadGlobal("/vendor/jsQR.js","jsQR");
  const decoded=jsQR(data.data,data.width,data.height,{inversionAttempts:"attemptBoth"});
  if(!decoded)throw new Error(t("No QR code was detected in this image.","Não foi detectado nenhum QR Code nesta imagem."));
  return {text:t("QR code content:\n","Conteúdo do QR Code:\n")+decoded.data};
 }

 const QRCode=await loadGlobal("/vendor/qrcode.min.js","QRCode");
 if(id==="bulk-qr-code-generator"){
  const lines=String(text||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(!lines.length)throw new Error(t("Paste one link or text per line.","Cola um link ou texto por linha."));
  if(lines.length>50)throw new Error(t("A maximum of 50 QR codes can be generated at once.","Podes gerar no máximo 50 QR Codes de uma vez."));
  const JSZip=await loadGlobal("/vendor/jszip.min.js","JSZip");
  const zip=new JSZip(),size=Math.max(256,Math.min(1000,Number(param("a"))||480));
  for(let i=0;i<lines.length;i++){
   progress(10+Math.round(i/lines.length*78),t("Creating QR code ","A criar QR Code ")+(i+1)+"/"+lines.length+"…");
   const url=await QRCode.toDataURL(lines[i],{width:size,margin:2,errorCorrectionLevel:"H",color:{dark:"#111827",light:"#FFFFFF"}});
   const response=await fetch(url);zip.file("qr-"+String(i+1).padStart(2,"0")+".png",await response.blob());
  }
  const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}});
  return {text:t("Created ","Criados ")+lines.length+t(" QR codes. Download the ZIP file."," QR Codes. Descarrega o ficheiro ZIP."),blob,name:"nexauren-qr-codes.zip"};
 }
 let contents="";
 if(id==="qr-whatsapp-generator"){
  const phone=String(param("a")||"").replace(/\D/g,"");
  if(phone.length<7||phone.length>15)throw new Error(t("Enter a phone number with country code.","Introduz um número de telefone com indicativo do país."));
  contents="https://wa.me/"+phone+(param("b")?"?text="+encodeURIComponent(param("b")):"");
 }else if(id==="qr-email-generator"){
  const email=String(param("a")||"").trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error(t("Enter a valid email address.","Introduz um endereço de e-mail válido."));
  contents="mailto:"+email+"?subject="+encodeURIComponent(param("b")||"")+"&body="+encodeURIComponent(param("c")||"");
 }else if(id==="qr-vcard-generator"){
  const name=String(param("a")||"").trim();
  if(!name)throw new Error(t("Enter at least a contact name.","Introduz pelo menos o nome do contacto."));
  const safe=value=>String(value||"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
  contents=["BEGIN:VCARD","VERSION:3.0","FN:"+safe(name),param("b")?"TEL;TYPE=CELL:"+safe(param("b")):"",param("c")?"EMAIL:"+safe(param("c")):"",param("d")?"ORG:"+safe(param("d")):"","END:VCARD"].filter(Boolean).join("\r\n");
 }else if(id==="qr-location-generator"){
  const lat=Number(param("a")),lon=Number(param("b"));
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat>90||lon < -180||lon>180)throw new Error(t("Enter valid latitude and longitude values.","Introduz valores válidos de latitude e longitude."));
  const label=String(param("c")||"").trim();
  contents="geo:"+lat+","+lon+(label?"?q="+lat+","+lon+"("+encodeURIComponent(label)+")":"");
 }else if(id==="wifi-qr-code-generator"){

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
 const size=Math.max(256,Math.min(1200,Number(id==="bulk-qr-code-generator"?param("a"):id==="qr-code-generator"?param("b"):640)||640));
 const level=id==="qr-code-generator"?(param("c")||"H"):"H";
 const dark=id==="qr-code-generator"?(param("d")||"#174D3A"):"#174D3A";
 const light=id==="qr-code-generator"?(param("e")||"#FFFFFF"):"#FFFFFF";
 const safeHex=value=>/^#[0-9A-Fa-f]{6}$/.test(value)?value:"#174D3A";
 const url=await QRCode.toDataURL(contents,{width:size,margin:2,errorCorrectionLevel:level,color:{dark:safeHex(dark),light:/^#[0-9A-Fa-f]{6}$/.test(light)?light:"#FFFFFF"}});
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
