const say=(pt,en)=>pt?pt:en;
const formatBytes=n=>n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(2)+" MB";

function imageAscii(bytes,start,length){
 return String.fromCharCode(...bytes.subarray(start,start+length));
}
function detectImageFormat(buffer,file){
 const bytes=new Uint8Array(buffer,0,Math.min(buffer.byteLength,64));
 if(bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return "jpeg";
 if(bytes.length>=8&&bytes[0]===0x89&&imageAscii(bytes,1,3)==="PNG")return "png";
 if(bytes.length>=12&&imageAscii(bytes,0,4)==="RIFF"&&imageAscii(bytes,8,4)==="WEBP")return "webp";
 if(bytes.length>=6&&["GIF87a","GIF89a"].includes(imageAscii(bytes,0,6)))return "gif";
 if(bytes.length>=2&&imageAscii(bytes,0,2)==="BM")return "bmp";
 if(bytes.length>=4&&((bytes[0]===0x49&&bytes[1]===0x49&&bytes[2]===0x2a&&bytes[3]===0)||(bytes[0]===0x4d&&bytes[1]===0x4d&&bytes[2]===0&&bytes[3]===0x2a)))return "tiff";
 if(bytes.length>=12&&imageAscii(bytes,4,4)==="ftyp"){
  const brands=[];
  for(let offset=8;offset+4<=bytes.length;offset+=4)brands.push(imageAscii(bytes,offset,4));
  if(brands.some(brand=>brand==="avif"||brand==="avis"))return "avif";
  if(brands.some(brand=>["heic","heix","hevc","hevx","mif1","msf1","heim","heis","hevm","hevs","heif"].includes(brand)))return "heic";
 }
 const mime=String(file?.type||"").toLowerCase();
 const mimeFormats={"image/jpeg":"jpeg","image/jpg":"jpeg","image/png":"png","image/webp":"webp","image/avif":"avif","image/heic":"heic","image/heif":"heic","image/gif":"gif","image/bmp":"bmp","image/tiff":"tiff"};
 if(mimeFormats[mime])return mimeFormats[mime];
 const extension=String(file?.name||"").split(".").pop().toLowerCase();
 const extensionFormats={jpg:"jpeg",jpeg:"jpeg",png:"png",webp:"webp",avif:"avif",heic:"heic",heif:"heic",gif:"gif",bmp:"bmp",tif:"tiff",tiff:"tiff"};
 return extensionFormats[extension]||"unknown";
}
const IMAGE_FORMAT_LABELS={jpeg:"JPEG",png:"PNG",webp:"WebP",avif:"AVIF",heic:"HEIC/HEIF",gif:"GIF",bmp:"BMP",tiff:"TIFF",unknown:"desconhecido"};
async function decodeWithLocalCodec(file,language="en"){
 let buffer;
 try{
  buffer=await file.arrayBuffer();
 }catch{
  throw new Error(language==="pt"?"Não foi possível ler os dados da imagem seleccionada.":"The selected image data could not be read.");
 }
 const format=detectImageFormat(buffer,file);
 const codecs={jpeg:"jpeg",png:"png",webp:"webp",avif:"avif",heic:"heic"};
 const codec=codecs[format];
 if(!codec){
  const supported="JPEG, PNG, WebP, AVIF, HEIC/HEIF, GIF e BMP";
  throw new Error(language==="pt"
   ?"Formato identificado: "+(format==="unknown"?"desconhecido":IMAGE_FORMAT_LABELS[format])+". Esta ferramenta suporta "+supported+". Exporta a imagem num desses formatos e tenta novamente."
   :"Detected format: "+(format==="unknown"?"unknown":IMAGE_FORMAT_LABELS[format])+". This tool supports JPEG, PNG, WebP, AVIF, HEIC/HEIF, GIF and BMP. Export the image in one of those formats and try again.");
 }
 try{
  const engine=await import("/vendor/codecs/"+codec+"/index.js");
  if(typeof engine.decode!=="function")throw new Error("The local decoder is unavailable.");
  const imageData=await engine.decode(buffer);
  if(!imageData||!imageData.width||!imageData.height)throw new Error("The decoder returned an empty image.");
  return {imageData,format,release:()=>{}};
 }catch{
  const label=format==="unknown"?(language==="pt"?"desconhecido":"unknown"):(IMAGE_FORMAT_LABELS[format]||format);
  throw new Error(language==="pt"
   ?"A imagem foi identificada como "+label+", mas o descodificador não conseguiu abri-la. O ficheiro pode estar incompleto ou danificado."
   :"The image was identified as "+label+", but its decoder could not open it. The file may be incomplete or damaged.");
 }
}
async function loadImageSource(file,language="en"){
 if(typeof createImageBitmap==="function"){
  try{
   const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
   return {source:bitmap,release:()=>{}};
  }catch{}
 }
 const loadFromBlob=async blob=>{
  if(typeof URL==="undefined"||typeof URL.createObjectURL!=="function")throw new Error("Object URLs are unavailable.");
  const url=URL.createObjectURL(blob);
  try{
   const image=new Image();
   image.decoding="async";
   await new Promise((resolve,reject)=>{
    image.onload=()=>resolve();
    image.onerror=()=>reject(new Error("Image decoding failed."));
    image.src=url;
    if(image.complete&&image.naturalWidth)resolve();
   });
   return {source:image,release:()=>URL.revokeObjectURL(url)};
  }catch(error){
   URL.revokeObjectURL(url);
   throw error;
  }
 };
 try{
  return await loadFromBlob(file);
 }catch{
  return await decodeWithLocalCodec(file,language);
 }
}
const IMAGE_MAX_BYTES=100*1048576;
const IMAGE_MAX_PIXELS=16000000;
const imageSourceInfo=new WeakMap();

function safeImageSize(width,height){
 const pixels=width*height;
 const ratio=Math.min(1,16000/Math.max(width,height),Math.sqrt(IMAGE_MAX_PIXELS/Math.max(1,pixels)));
 return {width:Math.max(1,Math.floor(width*ratio)),height:Math.max(1,Math.floor(height*ratio)),scaled:ratio<1};
}
function imageToBoundedData(source,width,height){
 const target=safeImageSize(width,height);
 const canvas=document.createElement("canvas");
 canvas.width=target.width;canvas.height=target.height;
 const context=canvas.getContext("2d",{willReadFrequently:true});
 if(!context)throw new Error("Canvas is unavailable in this browser.");
 context.drawImage(source,0,0,target.width,target.height);
 const data=context.getImageData(0,0,target.width,target.height);
 imageSourceInfo.set(data,{originalWidth:width,originalHeight:height,scaled:target.scaled});
 canvas.width=0;canvas.height=0;
 return data;
}
async function readImage(file,language="en"){
 if(!file||!file.size)throw new Error(language==="pt"?"Escolhe um ficheiro de imagem válido.":"Choose a valid image file.");
 if(file.size>IMAGE_MAX_BYTES)throw new Error(language==="pt"?"Este ficheiro excede 100 MB. Reduz o tamanho ou exporta uma cópia mais leve.":"This file is larger than 100 MB. Reduce its size or export a smaller copy.");
 const decoded=await loadImageSource(file,language);
 if(decoded.imageData){
  const {width,height}=decoded.imageData;
  if(!width||!height)throw new Error(language==="pt"?"Não foi possível identificar as dimensões da imagem.":"The image dimensions could not be identified.");
  const target=safeImageSize(width,height);
  if(!target.scaled){imageSourceInfo.set(decoded.imageData,{originalWidth:width,originalHeight:height,scaled:false});return decoded.imageData;}
  try{
   const data=await resizeData(decoded.imageData,target.width,target.height,"lanczos3");
   imageSourceInfo.set(data,{originalWidth:width,originalHeight:height,scaled:true});
   return data;
  }catch{
   throw new Error(language==="pt"?"Esta imagem tem uma resolução demasiado alta para a memória disponível. Exporta uma versão menor e tenta novamente.":"This image has too many pixels for the available memory. Export a smaller version and try again.");
  }
 }
 const bitmap=decoded.source;
 try{
  const width=bitmap.width||bitmap.naturalWidth;
  const height=bitmap.height||bitmap.naturalHeight;
  if(!width||!height)throw new Error(language==="pt"?"Não foi possível identificar as dimensões da imagem.":"The image dimensions could not be identified.");
  return imageToBoundedData(bitmap,width,height);
 }catch(error){
  if(error instanceof Error&&/memory|Canvas|canvas/i.test(error.message))throw new Error(language==="pt"?"Esta imagem é demasiado grande para a memória disponível no dispositivo. Experimenta uma versão com menor resolução.":"This image is too large for the memory available on this device. Try a lower-resolution copy.");
  throw error;
 }finally{
  bitmap.close?.();
  decoded.release?.();
 }
}

async function resizeData(data,width,height,method="lanczos3"){
 const engine=await import("/vendor/codecs/resize/index.js");
 return engine.default(data,{width,height,method,fitMethod:"stretch",premultiply:true,linearRGB:true});
}

async function encodeWebp(data,quality){
 const engine=await import("/vendor/codecs/webp/index.js");
 const bytes=await engine.encode(data,{quality,method:5,alpha_quality:100});
 return new Blob([bytes],{type:"image/webp"});
}

async function encodeJpeg(data,quality){
 const engine=await import("/vendor/codecs/jpeg/index.js");
 const bytes=await engine.encode(data,{quality,progressive:true,optimize_coding:true});
 return new Blob([bytes],{type:"image/jpeg"});
}

function canvasFromData(data){
 const canvas=document.createElement("canvas");
 canvas.width=data.width;
 canvas.height=data.height;
 const context=canvas.getContext("2d");
 if(!context)throw new Error("Canvas is unavailable.");
 context.putImageData(data,0,0);
 return canvas;
}

function flattenAlpha(data){
 const pixels=new Uint8ClampedArray(data.data);
 for(let i=0;i<pixels.length;i+=4){
  const alpha=pixels[i+3]/255;
  pixels[i]=Math.round(pixels[i]*alpha+255*(1-alpha));
  pixels[i+1]=Math.round(pixels[i+1]*alpha+255*(1-alpha));
  pixels[i+2]=Math.round(pixels[i+2]*alpha+255*(1-alpha));
  pixels[i+3]=255;
 }
 return new ImageData(pixels,data.width,data.height);
}
async function encodePng(data){
 const png=await new Promise((resolve,reject)=>{
  canvasFromData(data).toBlob(blob=>blob?resolve(blob):reject(new Error("PNG export failed.")),"image/png");
 });
 const optimizer=await import("/vendor/codecs/oxipng/index.js");
 const bytes=await optimizer.optimise(await png.arrayBuffer(),{level:3,interlace:false,optimiseAlpha:false});
 return new Blob([bytes],{type:"image/png"});
}

function cropImage(data,ratio){
 const sourceRatio=data.width/data.height;
 let sx=0,sy=0,sw=data.width,sh=data.height;
 if(sourceRatio>ratio){sw=Math.max(1,Math.round(data.height*ratio));sx=Math.floor((data.width-sw)/2);}
 else{sh=Math.max(1,Math.round(data.width/ratio));sy=Math.floor((data.height-sh)/2);}
 const canvas=document.createElement("canvas");
 canvas.width=sw;canvas.height=sh;
 const context=canvas.getContext("2d");
 context.putImageData(data,-sx,-sy);
 return context.getImageData(0,0,sw,sh);
}

function addWatermark(data,param){
 const canvas=canvasFromData(data);
 const context=canvas.getContext("2d");
 const width=data.width,height=data.height;
 const text=param("a")||"Nexauren";
 const position=param("b")||"bottom-right";
 const opacity=Math.max(10,Math.min(100,Number(param("d"))||78))/100;
 const size=Math.max(12,Math.round(Math.min(width,height)*(Math.max(2,Math.min(18,Number(param("e"))||6))/100)));
 const margin=Math.max(14,Math.round(Math.min(width,height)*.025));
 context.save();
 context.globalAlpha=opacity;
 context.font="700 "+size+"px system-ui,sans-serif";
 context.fillStyle=param("c")||"#FFFFFF";
 context.strokeStyle="rgba(0,0,0,.55)";
 context.lineWidth=Math.max(2,Math.round(size/10));
 const left=position.endsWith("left"),right=position.endsWith("right"),top=position.startsWith("top");
 context.textAlign=left?"left":right?"right":"center";
 context.textBaseline=top?"top":"bottom";
 const x=left?margin:right?width-margin:width/2;
 const y=top?margin:height-margin;
 context.strokeText(text,x,y,width-margin*2);
 context.fillText(text,x,y,width-margin*2);
 context.restore();
 return context.getImageData(0,0,width,height);
}

function fileName(file,mime,suffix){
 const extension=mime==="image/jpeg"?"jpg":mime==="image/png"?"png":"webp";
 return String(file.name||"image").replace(/\.[^.]+$/,"")+"-"+suffix+"."+extension;
}

function summary(file,blob,data,mime,language,strict){
 const saved=Math.round((1-blob.size/file.size)*100);
 const line=saved>0
  ? (language==="pt"?"Redução: ":"Saved: ")+saved+"%"
  : (language==="pt"?"Resultado: ":"Result: ")+(saved<0?Math.abs(saved)+"% larger":"same size");
 return (language==="pt"?"Imagem processada: ":"Image processed: ")+data.width+" × "+data.height+" px\n"+
  (language==="pt"?"Formato: ":"Format: ")+mime.replace("image/","").toUpperCase()+"\n"+
  (language==="pt"?"Original: ":"Original: ")+formatBytes(file.size)+"\n"+
  (language==="pt"?"Resultado: ":"Output: ")+formatBytes(blob.size)+"\n"+line+
  (strict&&saved<=0?(language==="pt"?"\nO ficheiro não foi reduzido. O original não foi alterado.":"\nThe file was not reduced. Your original is unchanged."):"");
}

export async function runImageTool(id,file,param,progress,language="en"){
 if(id==="image-base64"){
  if(!file||!file.size)throw new Error(language==="pt"?"Escolhe uma imagem válida.":"Choose a valid image.");
  if(file.size>5*1048576)throw new Error(language==="pt"?"Para manter a página rápida, escolhe uma imagem até 5 MB.":"To keep the page responsive, choose an image up to 5 MB.");
  const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error(language==="pt"?"Não foi possível ler esta imagem.":"The image could not be read."));reader.readAsDataURL(file);});
  return {text:dataUrl};
 }
 let data=await readImage(file,language);
 if(id==="image-info"){
  const detected=detectImageFormat(await file.slice(0,64).arrayBuffer(),file);
  const type=({jpeg:"JPEG",png:"PNG",webp:"WebP",avif:"AVIF",heic:"HEIC/HEIF",gif:"GIF",bmp:"BMP",tiff:"TIFF"})[detected]||(language==="pt"?"Desconhecido":"Unknown");
  const bytes=file.size<1048576?(file.size/1024).toFixed(1)+" KB":(file.size/1048576).toFixed(2)+" MB";
  const source=imageSourceInfo.get(data)||{originalWidth:data.width,originalHeight:data.height,scaled:false};
  const width=source.originalWidth,height=source.originalHeight;
  return {text:(language==="pt"?"Nome: ":"Name: ")+(file.name||"image")+"\\n"+(language==="pt"?"Formato: ":"Format: ")+type+"\\n"+(language==="pt"?"Dimensões: ":"Dimensions: ")+width+" × "+height+" px\\n"+(source.scaled?(language==="pt"?"Resolução de processamento: ":"Processing resolution: ")+data.width+" × "+data.height+" px\\n":"")+(language==="pt"?"Tamanho: ":"File size: ")+bytes+"\\n"+(language==="pt"?"Proporção: ":"Aspect ratio: ")+(width/height).toFixed(3)+"\\n"+(language==="pt"?"Pixels: ":"Pixels: ")+(width*height).toLocaleString()};
 }
 if(["image-rotate","image-flip","image-grayscale","image-invert"].includes(id)){
  progress(35,language==="pt"?"A preparar a imagem…":"Preparing image…");
  let canvas=document.createElement("canvas");
  if(id==="image-rotate"){
   const turns=Number(param("a")||90),angle=((turns%360)+360)%360;
   if(![90,180,270].includes(angle))throw new Error(language==="pt"?"Escolhe 90, 180 ou 270 graus.":"Choose 90, 180 or 270 degrees.");
   canvas.width=angle===180?data.width:data.height;canvas.height=angle===180?data.height:data.width;
   const ctx=canvas.getContext("2d");
   ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);
   const source=document.createElement("canvas");source.width=data.width;source.height=data.height;
   source.getContext("2d").putImageData(data,0,0);
   ctx.drawImage(source,-data.width/2,-data.height/2);
  }else{
   canvas.width=data.width;canvas.height=data.height;
   const ctx=canvas.getContext("2d");
   ctx.putImageData(data,0,0);
   if(id==="image-flip"){
    const flipped=document.createElement("canvas");flipped.width=data.width;flipped.height=data.height;
    const fctx=flipped.getContext("2d");
    const mode=param("a")||"horizontal";
    fctx.translate(mode==="horizontal"?data.width:0,mode==="vertical"?data.height:0);
    fctx.scale(mode==="horizontal"?-1:1,mode==="vertical"?-1:1);
    fctx.drawImage(canvas,0,0);canvas=flipped;
   }else{
    const pixels=ctx.getImageData(0,0,data.width,data.height);
    for(let i=0;i<pixels.data.length;i+=4){
     if(id==="image-grayscale"){
      const gray=Math.round(.2126*pixels.data[i]+.7152*pixels.data[i+1]+.0722*pixels.data[i+2]);
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray;
     }else{
      pixels.data[i]=255-pixels.data[i];pixels.data[i+1]=255-pixels.data[i+1];pixels.data[i+2]=255-pixels.data[i+2];
     }
    }
    ctx.putImageData(pixels,0,0);
   }
  }
  progress(80,language==="pt"?"A exportar imagem…":"Exporting image…");
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Image export failed.")),"image/png"));
  const names={"image-rotate":"rotated","image-flip":"flipped","image-grayscale":"grayscale","image-invert":"inverted"};
  const name=String(file.name||"image").replace(/\.[^.]+$/,"")+"-"+names[id]+".png";
  return {text:(language==="pt"?"Imagem processada: ":"Image processed: ")+canvas.width+" × "+canvas.height+" px\n"+(language==="pt"?"Formato de saída: PNG":"Output format: PNG"),blob,name,preview:true};
 }
 const originalWidth=data.width,originalHeight=data.height;
 const compressor=id==="image-compressor";
 if(id==="image-compressor"||id==="image-resizer"){
  const maxWidth=Math.max(1,Math.min(12000,Number(param(id==="image-compressor"?"b":"a"))||data.width));
  const maxHeight=Math.max(1,Math.min(12000,Number(param(id==="image-compressor"?"c":"b"))||data.height));
  const ratio=Math.min(1,maxWidth/data.width,maxHeight/data.height);
  const width=Math.max(1,Math.round(data.width*ratio));
  const height=Math.max(1,Math.round(data.height*ratio));
  if(width!==data.width||height!==data.height){
   progress(24,language==="pt"?"A redimensionar com Lanczos 3…":"Resizing with Lanczos 3…");
   data=await resizeData(data,width,height,"lanczos3");
  }
 }
 if(id==="image-cropper"){
  const choice=param("a")||"1:1";
  const ratios={"1:1":1,"4:5":.8,"3:2":1.5,"16:9":16/9};
  const ratio=ratios[choice]||data.width/data.height;
  data=cropImage(data,ratio);
 }
 if(id==="image-watermark")data=addWatermark(data,param);

 let mime=id==="image-compressor"||id==="image-resizer"?(param("d")||"image/webp"):
  id==="image-cropper"?(param("b")||"image/webp"):
  id==="image-converter"?(param("a")||"image/webp"):(param("f")||"image/webp");
 const qualityKey=id==="image-compressor"?"a":id==="image-resizer"?"e":id==="image-cropper"?"c":id==="image-converter"?"b":"quality";
 let quality=Math.max(35,Math.min(95,Number(param(qualityKey))||80));
 progress(58,language==="pt"?"A codificar com o motor seleccionado…":"Encoding with the selected codec…");

 let blob;
 if(mime==="image/png"){
  blob=await encodePng(data);
 }else if(compressor){
  for(let attempt=0;attempt<6;attempt++){
   const q=Math.max(30,quality-attempt*10);
   blob=mime==="image/jpeg"?await encodeJpeg(flattenAlpha(data),q):await encodeWebp(data,q);
   if(blob.size<file.size)break;
  }
  if(!blob||blob.size>=file.size){
   throw new Error(language==="pt"
    ?"Estas definições não reduziram o ficheiro. Escolhe WebP, baixa a qualidade ou reduz as dimensões. O original não foi alterado."
    :"These settings did not reduce the file. Choose WebP, lower the quality or reduce dimensions. Your original is unchanged.");
  }
 }else{
  blob=mime==="image/jpeg"?await encodeJpeg(flattenAlpha(data),quality):await encodeWebp(data,quality);
 }
 if(compressor&&mime==="image/png"&&blob.size>=file.size){
  throw new Error(language==="pt"
   ?"PNG é optimizado sem perdas e este ficheiro não ficou menor. Escolhe WebP para obter uma compressão mais forte. O original não foi alterado."
   :"PNG uses lossless optimisation and this file did not become smaller. Choose WebP for stronger compression. Your original is unchanged.");
 }
 const stats=summary(file,blob,data,mime,language,compressor);
 if(language==="pt"&&mime==="image/png"&&id==="image-compressor"){
  return {text:stats+"\nNota: PNG mantém a qualidade original; WebP reduz mais o tamanho.",blob,name:fileName(file,mime,id),preview:true};
 }
 if(language!=="pt"&&mime==="image/png"&&id==="image-compressor"){
  return {text:stats+"\nNote: PNG preserves original quality; WebP usually reduces file size further.",blob,name:fileName(file,mime,id),preview:true};
 }
 return {text:stats,blob,name:fileName(file,mime,id),preview:true,originalWidth,originalHeight};
}
