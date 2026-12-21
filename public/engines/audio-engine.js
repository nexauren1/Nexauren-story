const MAX_BYTES=25*1048576;
const MAX_SECONDS=300;
const formatSize=bytes=>bytes<1048576?(bytes/1024).toFixed(1)+" KB":(bytes/1048576).toFixed(2)+" MB";

function makeWav(channelData,sampleRate){
 const channels=channelData.length,length=channelData[0].length,bytesPerSample=2;
 const output=new ArrayBuffer(44+length*channels*bytesPerSample),view=new DataView(output);
 const write=(offset,text)=>{for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i));};
 write(0,"RIFF");view.setUint32(4,36+length*channels*bytesPerSample,true);write(8,"WAVE");
 write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);
 view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*channels*bytesPerSample,true);
 view.setUint16(32,channels*bytesPerSample,true);view.setUint16(34,16,true);
 write(36,"data");view.setUint32(40,length*channels*bytesPerSample,true);
 let offset=44;
 for(let i=0;i<length;i++)for(let channel=0;channel<channels;channel++){
  const sample=Math.max(-1,Math.min(1,channelData[channel][i]||0));
  view.setInt16(offset,sample<0?sample*32768:sample*32767,true);offset+=2;
 }
 return new Blob([output],{type:"audio/wav"});
}
async function decodeAudio(file,language){
 const t=(en,pt)=>language==="pt"?pt:en;
 if(!file)throw new Error(t("Choose an audio file.","Escolhe um ficheiro de áudio."));
 if(file.size>MAX_BYTES)throw new Error(t("Choose an audio file smaller than 25 MB to avoid using too much memory on your device.","Escolhe um ficheiro de áudio inferior a 25 MB para evitar consumo excessivo de memória no dispositivo."));
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)throw new Error(t("This browser does not support Web Audio. Try an updated browser.","Este navegador não suporta Web Audio. Experimenta um navegador actualizado."));
 const context=new AudioContextClass();
 try{
  const buffer=await context.decodeAudioData(await file.arrayBuffer());
  if(!Number.isFinite(buffer.duration)||buffer.duration<=0)throw new Error(t("The audio file could not be decoded.","Não foi possível descodificar o ficheiro de áudio."));
  if(buffer.duration>MAX_SECONDS)throw new Error(t("For stability on mobile devices, audio is limited to 5 minutes per operation.","Para manter a estabilidade em telemóveis, cada operação está limitada a 5 minutos de áudio."));
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>new Float32Array(buffer.getChannelData(i)));
  return {channels,sampleRate:buffer.sampleRate,duration:buffer.duration,format:file.type||"unknown"};
 }finally{await context.close().catch(()=>{});}
}
const safeDuration=(value,fallback,max)=>{const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):fallback;};

export async function runAudioTool(id,file,param,progress,language="en"){
 const pt=language==="pt",t=(en,ptText)=>pt?ptText:en;
 const data=await decodeAudio(file,language);
 let channels=data.channels,sampleRate=data.sampleRate;
 const originalSamples=channels[0].length;
 if(id==="audio-info"){
  return {text:t("File: ","Ficheiro: ")+(file.name||"audio")+"\n"+t("Format: ","Formato: ")+data.format+"\n"+t("Duration: ","Duração: ")+data.duration.toFixed(2)+" s\n"+t("Sample rate: ","Frequência de amostragem: ")+sampleRate+" Hz\n"+t("Channels: ","Canais: ")+channels.length+"\n"+t("Samples per channel: ","Amostras por canal: ")+originalSamples+"\n"+t("File size: ","Tamanho do ficheiro: ")+formatSize(file.size)};
 }
 progress(25,t("Processing audio…","A processar áudio…"));
 if(id==="audio-cutter"){
  const start=safeDuration(param("a"),0,data.duration),end=safeDuration(param("b"),data.duration,data.duration);
  if(end<=start)throw new Error(t("End time must be later than start time.","O tempo final tem de ser posterior ao tempo inicial."));
  const from=Math.floor(start*sampleRate),to=Math.min(originalSamples,Math.floor(end*sampleRate));
  channels=channels.map(channel=>channel.slice(from,to));
 }else if(id==="audio-normalizer"){
  const targetDb=Math.max(-12,Math.min(0,Number(param("a")||-1))),target=10**(targetDb/20);
  let peak=0;for(const channel of channels)for(let i=0;i<channel.length;i++)peak=Math.max(peak,Math.abs(channel[i]));
  if(peak<1e-8)throw new Error(t("The audio is silent and cannot be normalized.","O áudio está em silêncio e não pode ser normalizado."));
  const gain=target/peak;
  channels=channels.map(channel=>Float32Array.from(channel,sample=>sample*gain));
 }else if(id==="audio-trim-silence"){
  const thresholdDb=Math.max(-80,Math.min(-10,Number(param("a")||-45))),threshold=10**(thresholdDb/20);
  let first=originalSamples,last=-1;
  for(let i=0;i<originalSamples;i++){
   let peak=0;for(const channel of channels)peak=Math.max(peak,Math.abs(channel[i]));
   if(peak>=threshold){if(first===originalSamples)first=i;last=i;}
  }
  if(last<first)throw new Error(t("No audio above the selected silence threshold was found.","Não foi encontrado áudio acima do limiar de silêncio seleccionado."));
  channels=channels.map(channel=>channel.slice(first,last+1));
 }else if(id==="audio-volume"){
  const db=Math.max(-24,Math.min(24,Number(param("a")||0))),gain=10**(db/20);
  channels=channels.map(channel=>Float32Array.from(channel,sample=>Math.max(-1,Math.min(1,sample*gain))));
 }else if(id==="audio-fade-in"||id==="audio-fade-out"){
  const seconds=safeDuration(param("a"),2,data.duration);
  const fadeSamples=Math.min(originalSamples,Math.max(1,Math.floor(seconds*sampleRate)));
  channels=channels.map(channel=>{
   const output=new Float32Array(channel);
   for(let i=0;i<fadeSamples;i++){
    const gain=id==="audio-fade-in"?i/Math.max(1,fadeSamples-1):(fadeSamples-1-i)/Math.max(1,fadeSamples-1);
    const index=id==="audio-fade-in"?i:channel.length-fadeSamples+i;
    output[index]*=gain;
   }
   return output;
  });
 }else if(id==="audio-reverse"){
  channels=channels.map(channel=>Float32Array.from(channel).reverse());
 }else if(id==="audio-speed"){
  const speed=Math.max(.5,Math.min(2,Number(param("a")||1)));
  if(speed===1)return {text:t("Playback speed is already 1×. No change was made.","A velocidade já está em 1×. Não foi feita nenhuma alteração.")};
  const newLength=Math.max(1,Math.floor(originalSamples/speed));
  channels=channels.map(channel=>{
   const output=new Float32Array(newLength);
   for(let i=0;i<newLength;i++){
    const position=i*speed,left=Math.floor(position),right=Math.min(channel.length-1,left+1),fraction=position-left;
    output[i]=channel[left]*(1-fraction)+channel[right]*fraction;
   }
   return output;
  });
 }else if(id==="audio-mono"){
  if(channels.length>1){
   const mono=new Float32Array(originalSamples);
   for(const channel of channels)for(let i=0;i<originalSamples;i++)mono[i]+=channel[i]/channels.length;
   channels=[mono];
  }
 }else{
  throw new Error(t("This audio operation is not available.","Esta operação de áudio não está disponível."));
 }
 progress(80,t("Creating WAV file…","A criar ficheiro WAV…"));
 const blob=makeWav(channels,sampleRate);
 const duration=channels[0].length/sampleRate;
 const suffix=id.replace("audio-","");
 const names={
  "audio-cutter":t("Audio segment exported.","Segmento de áudio exportado."),
  "audio-normalizer":t("Audio peak normalized.","Pico de áudio normalizado."),
  "audio-trim-silence":t("Leading and trailing silence trimmed.","Silêncio inicial e final removidos."),
  "audio-volume":t("Audio gain adjusted. Samples were limited to prevent clipping.","Ganho de áudio ajustado. As amostras foram limitadas para evitar clipping."),
  "audio-fade-in":t("Fade-in applied.","Fade-in aplicado."),
  "audio-fade-out":t("Fade-out applied.","Fade-out aplicado."),
  "audio-reverse":t("Audio reversed.","Áudio invertido."),
  "audio-speed":t("Audio speed changed. Pitch changes as well.","Velocidade alterada. O tom também muda."),
  "audio-mono":t("Audio converted to mono.","Áudio convertido para mono.")
 };
 return {text:names[id]+"\n"+t("Duration: ","Duração: ")+duration.toFixed(2)+" s\n"+t("Channels: ","Canais: ")+channels.length+"\n"+t("Sample rate: ","Frequência de amostragem: ")+sampleRate+" Hz\n"+t("WAV output: ","Ficheiro WAV: ")+formatSize(blob.size),blob,name:(file.name||"audio").replace(/\.[^.]+$/,"")+"-"+suffix+".wav"};
}
