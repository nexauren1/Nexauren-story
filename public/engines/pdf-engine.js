const sizeLabel=bytes=>bytes<1048576?(bytes/1024).toFixed(1)+" KB":(bytes/1048576).toFixed(2)+" MB";
function loadGlobal(src,name){
 if(window[name])return Promise.resolve(window[name]);
 return new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src=src;script.async=true;
  script.onload=()=>window[name]?resolve(window[name]):reject(new Error(name+" failed to initialise."));
  script.onerror=()=>reject(new Error("Could not load the local "+name+" engine."));
  document.head.append(script);
 });
}
async function loadPdfJs(){
 if(window.NexaurenPdfjs)return window.NexaurenPdfjs;
 const pdfjs=await import("/vendor/pdf.mjs");
 pdfjs.GlobalWorkerOptions.workerSrc="/vendor/pdf.worker.mjs";
 window.NexaurenPdfjs=pdfjs;
 return pdfjs;
}
async function loadPdfDocument(bytes,PDFDocument,t){
 try{return await PDFDocument.load(bytes);}
 catch(error){
  const message=String(error?.message||"");
  if(/encrypt|password|decrypt/i.test(message))throw new Error(t("This PDF is password-protected or encrypted and cannot be opened by this tool.","Este PDF está protegido por palavra-passe ou encriptação e não pode ser aberto por esta ferramenta."));
  throw new Error(t("The PDF could not be opened. It may be damaged, incomplete or not a valid PDF file.","Não foi possível abrir o PDF. Pode estar danificado, incompleto ou não ser um ficheiro PDF válido."));
 }
}
function pageIndexes(value,total){
 if(!value.trim())throw new Error("Enter pages to extract, for example 1-3,5.");
 const indexes=[];
 for(const piece of value.split(",")){
  const match=piece.trim().match(/^([0-9]+)(?:\s*-\s*([0-9]+))?$/);
  if(!match)throw new Error("Invalid page range: "+piece);
  const start=Number(match[1]),end=Number(match[2]||match[1]);
  if(start<1||end<start||end>total)throw new Error("Page range is outside this document.");
  for(let page=start;page<=end;page++)if(!indexes.includes(page-1))indexes.push(page-1);
 }
 return indexes;
}
const PDF_MAX_RENDER_PIXELS=12000000;
async function renderPage(pdf,pageNumber,scale){
 const page=await pdf.getPage(pageNumber);
 const requestedViewport=page.getViewport({scale});
 const requestedPixels=requestedViewport.width*requestedViewport.height;
 const safeScale=scale*Math.min(1,Math.sqrt(PDF_MAX_RENDER_PIXELS/Math.max(1,requestedPixels)));
 const viewport=page.getViewport({scale:safeScale});
 const canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
 const context=canvas.getContext("2d",{alpha:false});
 if(!context)throw new Error("Canvas is not available or device memory is exhausted.");
 context.fillStyle="#FFFFFF";context.fillRect(0,0,canvas.width,canvas.height);
 await page.render({canvasContext:context,viewport,background:"#FFFFFF"}).promise;
 return {canvas,viewport,scale:safeScale};
}
async function imageFromFile(file){
 let bitmap;
 try{if(typeof createImageBitmap==="function")bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});}catch{}
 if(!bitmap){
  const url=URL.createObjectURL(file);
  try{
   bitmap=await new Promise((resolve,reject)=>{
    const img=new Image();img.decoding="async";
    img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("The selected image could not be decoded. Check that the file is valid and not damaged."));
    img.src=url;
   });
  }finally{URL.revokeObjectURL(url);}
 }
 const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;
 if(!width||!height)throw new Error("Invalid image dimensions.");
 const ratio=Math.min(1,Math.sqrt(16000000/(width*height)),16000/Math.max(width,height));
 const safeWidth=Math.max(1,Math.floor(width*ratio)),safeHeight=Math.max(1,Math.floor(height*ratio));
 const canvas=document.createElement("canvas");canvas.width=safeWidth;canvas.height=safeHeight;
 const ctx=canvas.getContext("2d");
 if(!ctx){bitmap.close?.();throw new Error("The image is too large for the available device memory.");}
 ctx.fillStyle="#FFFFFF";ctx.fillRect(0,0,safeWidth,safeHeight);ctx.drawImage(bitmap,0,0,safeWidth,safeHeight);bitmap.close?.();
 return canvas;
}
async function runPdfRasterTool(id,file,param,progress,t){
 const pdfjs=await loadPdfJs();
 let source;
 try{source=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;}
 catch(error){
  const message=String(error?.message||"");
  if(/password|encrypted/i.test(message))throw new Error(t("This PDF is password-protected or encrypted. Remove the password and try again.","Este PDF está protegido por palavra-passe ou encriptação. Remove a palavra-passe e tenta novamente."));
  throw new Error(t("The PDF could not be read by the page renderer. It may be damaged or use an unsupported feature.","O motor de páginas não conseguiu ler este PDF. Pode estar danificado ou usar uma funcionalidade não suportada."));
 }
 throw new Error(t("This PDF operation is unavailable.","Esta operação PDF não está disponível."));
}

export async function runPdfTool(id,files,param,progress,language="en"){
 const pt=language==="pt";
 const t=(en,ptText)=>pt?ptText:en;
 if(!files.length)throw new Error(t("Choose a PDF file.","Escolhe um ficheiro PDF."));
 if(files.some(file=>file.size>100*1048576))throw new Error(t("Each file must be smaller than 100 MB.","Cada ficheiro deve ter menos de 100 MB."));
 if(id==="pdf-compressor"||id==="pdf-to-jpg")return runPdfRasterTool(id,files[0],param,progress,t);
 const PDFLib=await loadGlobal("/vendor/pdf-lib.min.js","PDFLib");
 const {PDFDocument,degrees}=PDFLib;
 if(id==="pdf-merger"){
  if(files.length<2)throw new Error(t("Choose at least two PDF files.","Escolhe pelo menos dois ficheiros PDF."));
  const output=await PDFDocument.create();
  for(let i=0;i<files.length;i++){
   progress(10+i/files.length*78,t("Adding file ","A adicionar ficheiro ")+(i+1)+"/"+files.length+"…");
   const source=await loadPdfDocument(await files[i].arrayBuffer(),PDFDocument,t);
   const pages=await output.copyPages(source,source.getPageIndices());
   pages.forEach(page=>output.addPage(page));
  }
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Merged ","Juntados ")+files.length+" PDFs\n"+t("Pages: ","Páginas: ")+output.getPageCount()+"\n"+t("Output: ","Resultado: ")+sizeLabel(blob.size),blob,name:"nexauren-merged.pdf"};
 }
 if(id==="jpg-to-pdf"){
  const output=await PDFDocument.create(),margin=Number(param("b"))||0,layout=param("a")||"fit";
  for(let i=0;i<files.length;i++){
   const file=files[i];progress(10+i/files.length*78,t("Adding image ","A adicionar imagem ")+(i+1)+"/"+files.length+"…");
   if(!file.type.startsWith("image/")&&!/\.(png|jpe?g|webp)$/i.test(file.name))throw new Error(t("Choose JPG, PNG or WebP images.","Escolhe imagens JPG, PNG ou WebP."));
   const canvas=await imageFromFile(file);
   const jpg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image conversion failed.")),"image/jpeg",.94));
   const image=await output.embedJpg(await jpg.arrayBuffer());
   let pageWidth=image.width+margin*2,pageHeight=image.height+margin*2;
   if(layout==="a4"){pageWidth=595.28;pageHeight=841.89;}
   if(layout==="letter"){pageWidth=612;pageHeight=792;}
   const page=output.addPage([pageWidth,pageHeight]);
   const availableW=Math.max(1,pageWidth-margin*2),availableH=Math.max(1,pageHeight-margin*2);
   const scale=Math.min(availableW/image.width,availableH/image.height);
   const w=image.width*scale,h=image.height*scale;
   page.drawImage(image,{x:(pageWidth-w)/2,y:(pageHeight-h)/2,width:w,height:h});
   canvas.width=0;canvas.height=0;
  }
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Created a PDF with ","PDF criado com ")+files.length+t(" images."," imagens.")+"\n"+t("Output: ","Resultado: ")+sizeLabel(blob.size),blob,name:"images-to-pdf.pdf"};
 }
 const file=files[0],pdf=await loadPdfDocument(await file.arrayBuffer(),PDFDocument,t);
 const total=pdf.getPageCount();
 if(id==="pdf-rotate"){
  const angle=Number(param("a")||90);
  if(![90,180,270].includes(angle))throw new Error(t("Choose 90, 180 or 270 degrees.","Escolhe 90, 180 ou 270 graus."));
  pdf.getPages().forEach(page=>page.setRotation(degrees((page.getRotation().angle+angle)%360)));
  const bytes=await pdf.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Rotated ","Rodadas ")+total+t(" pages by "," páginas em ")+angle+t(" degrees."," graus."),blob,name:file.name.replace(/\.pdf$/i,"")+"-rotated.pdf"};
 }
 if(id==="pdf-remove-pages"){
  const remove=new Set(pageIndexes(param("a"),total));
  const keep=Array.from({length:total},(_,i)=>i).filter(i=>!remove.has(i));
  if(!keep.length)throw new Error(t("At least one page must remain in the PDF.","O PDF tem de manter pelo menos uma página."));
  const output=await PDFDocument.create(),pages=await output.copyPages(pdf,keep);
  pages.forEach(page=>output.addPage(page));
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Removed pages: ","Páginas removidas: ")+[...remove].map(i=>i+1).join(", ")+"\n"+t("Pages remaining: ","Páginas restantes: ")+keep.length,blob,name:file.name.replace(/\.pdf$/i,"")+"-pages-removed.pdf"};
 }
 if(id==="pdf-reorder-pages"){
  const order=pageIndexes(param("a"),total);
  if(order.length!==total)throw new Error(t("Enter every page number exactly once, separated by commas. Example: 3,1,2.","Introduz todos os números de página uma única vez, separados por vírgulas. Exemplo: 3,1,2."));
  const output=await PDFDocument.create(),pages=await output.copyPages(pdf,order);
  pages.forEach(page=>output.addPage(page));
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("New page order: ","Nova ordem das páginas: ")+order.map(i=>i+1).join(", "),blob,name:file.name.replace(/\.pdf$/i,"")+"-reordered.pdf"};
 }
 if(id==="pdf-duplicate-page"){
  const target=Math.floor(Number(param("a"))),copies=Math.max(1,Math.min(10,Math.floor(Number(param("b"))||1)));
  if(!Number.isInteger(target)||target<1||target>total)throw new Error(t("Choose a valid page number.","Escolhe um número de página válido."));
  const order=[];
  for(let i=0;i<total;i++){order.push(i);if(i===target-1)for(let j=0;j<copies;j++)order.push(i);}
  const output=await PDFDocument.create(),pages=await output.copyPages(pdf,order);
  pages.forEach(page=>output.addPage(page));
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Duplicated page ","Duplicada a página ")+target+t(" "," ")+copies+t(" time(s). New page count: "," vez(es). Total de páginas: ")+order.length,blob,name:file.name.replace(/\.pdf$/i,"")+"-page-duplicated.pdf"};
 }
 if(id==="pdf-clean-metadata"){
  pdf.setTitle("");pdf.setAuthor("");pdf.setSubject("");pdf.setKeywords([]);
  pdf.setCreator("");pdf.setProducer("");
  const now=new Date();pdf.setCreationDate(now);pdf.setModificationDate(now);
  const bytes=await pdf.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Cleared standard PDF title, author, subject, keywords, creator and producer fields. Document dates were refreshed.","Foram limpos os campos padrão de título, autor, assunto, palavras-chave, criador e produtor. As datas do documento foram actualizadas."),blob,name:file.name.replace(/\.pdf$/i,"")+"-metadata-cleaned.pdf"};
 }

 if(id==="pdf-page-counter"){
  return {text:t("Pages: ","Páginas: ")+total+"\n"+t("File name: ","Nome do ficheiro: ")+(file.name||"document.pdf")+"\n"+t("File size: ","Tamanho do ficheiro: ")+sizeLabel(file.size)};
 }
 if(id==="pdf-metadata"){
  const values=[
   ["Title",pdf.getTitle()],["Author",pdf.getAuthor()],["Subject",pdf.getSubject()],["Keywords",pdf.getKeywords()],["Creator",pdf.getCreator()],["Producer",pdf.getProducer()],["Creation date",pdf.getCreationDate()?.toISOString?.()],["Modification date",pdf.getModificationDate()?.toISOString?.()]
  ];
  return {text:values.map(([label,value])=>label+": "+(value||"—")).join("\n")+"\n"+t("Pages: ","Páginas: ")+total+"\n"+t("File size: ","Tamanho do ficheiro: ")+sizeLabel(file.size)};
 }

 if(id==="pdf-splitter"){
  const indexes=pageIndexes(param("a"),total),out=await PDFDocument.create();
  const pages=await out.copyPages(pdf,indexes);pages.forEach(page=>out.addPage(page));
  const bytes=await out.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  return {text:t("Extracted pages: ","Páginas extraídas: ")+indexes.map(i=>i+1).join(", ")+"\n"+t("Output: ","Resultado: ")+sizeLabel(blob.size),blob,name:"extracted-pages.pdf"};
 }
 if(id==="pdf-compressor"){
  const PDFLib=await loadGlobal("/vendor/pdf-lib.min.js","PDFLib");
  const {PDFDocument}=PDFLib;
  const totalPages=source.numPages;
  const quality=Math.max(35,Math.min(85,Number(param("a"))||58))/100;
  const scale=Math.max(.8,Math.min(1.6,Number(param("b"))||1));
  const pdfjs=await loadPdfJs(),source=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const output=await PDFDocument.create();
  try{
   for(let number=1;number<=totalPages;number++){
    progress(8+(number/totalPages)*82,t("Rebuilding page ","A reconstruir página ")+number+"/"+totalPages+"…");
    const {canvas,viewport,scale:actualScale}=await renderPage(source,number,scale);
    const jpg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not encode PDF page.")),"image/jpeg",quality));
    const image=await output.embedJpg(await jpg.arrayBuffer());
    const page=output.addPage([viewport.width/actualScale,viewport.height/actualScale]);
    page.drawImage(image,{x:0,y:0,width:viewport.width/actualScale,height:viewport.height/actualScale});
    canvas.width=0;canvas.height=0;
   }
  }finally{await source.destroy?.();}
  const bytes=await output.save({useObjectStreams:true}),blob=new Blob([bytes],{type:"application/pdf"});
  if(blob.size>=file.size)throw new Error(t("This PDF did not become smaller. Lower the quality or resolution. The original is unchanged.","Este PDF não ficou mais pequeno. Reduz a qualidade ou a resolução. O original não foi alterado."));
  return {text:t("PDF compressed: ","PDF comprimido: ")+sizeLabel(file.size)+" → "+sizeLabel(blob.size)+" ("+Math.round((1-blob.size/file.size)*100)+"% "+t("smaller","mais pequeno")+")\n"+t("Pages: ","Páginas: ")+source.numPages+"\n"+t("Important: text and links are flattened into page images.","Importante: o texto e as ligações ficam transformados em imagens."),blob,name:file.name.replace(/\.pdf$/i,"")+"-compressed.pdf"};
 }
 if(id==="pdf-to-jpg"){
  const pdfjs=await loadPdfJs(),source=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const JSZip=await loadGlobal("/vendor/jszip.min.js","JSZip"),zip=new JSZip();
  const quality=Math.max(45,Math.min(95,Number(param("a"))||82))/100;
  const scale=Math.max(1,Math.min(2,Number(param("b"))||1.5));
  try{
   for(let number=1;number<=totalPages;number++){
    progress(8+(number/totalPages)*82,t("Exporting page ","A exportar página ")+number+"/"+totalPages+"…");
    const {canvas}=await renderPage(source,number,scale);
    const jpg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("JPG export failed.")),"image/jpeg",quality));
    zip.file("page-"+String(number).padStart(3,"0")+".jpg",jpg);
    canvas.width=0;canvas.height=0;
   }
  }finally{await source.destroy?.();}
  const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}});
  return {text:t("Exported ","Exportadas ")+totalPages+t(" PDF pages as JPG images."," páginas do PDF como imagens JPG.")+"\n"+t("ZIP size: ","Tamanho do ZIP: ")+sizeLabel(blob.size),blob,name:file.name.replace(/\.pdf$/i,"")+"-pages.zip"};
 }
 throw new Error(t("This PDF operation is unavailable.","Esta operação PDF não está disponível."));
}
