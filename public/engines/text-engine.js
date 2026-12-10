function splitWords(text){return text.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/([a-z0-9])([A-Z])/g,"$1 $2").match(/[\p{L}\p{N}]+/gu)||[];}
function wordCount(text){return (text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;}
function encodeBase64(text){
 const bytes=new TextEncoder().encode(text);
 let binary="";
 for(let index=0;index<bytes.length;index+=0x8000)binary+=String.fromCharCode(...bytes.subarray(index,index+0x8000));
 return btoa(binary);
}
function decodeBase64(text){
 const binary=atob(text.replace(/\s/g,""));
 const bytes=Uint8Array.from(binary,character=>character.charCodeAt(0));
 return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
function escapeRegex(value){return value.replace(/[.*+?^$()|[\]\\]/g,"\\$&");}
function randomPassword(length,options){
 let alphabet="";
 if(options.upper)alphabet+="ABCDEFGHJKLMNPQRSTUVWXYZ";
 if(options.lower)alphabet+="abcdefghijkmnopqrstuvwxyz";
 if(options.numbers)alphabet+="23456789";
 if(options.symbols)alphabet+="!@#$%^&*()-_=+[]{}:,.?";
 if(!alphabet)throw new Error("Select at least one character type.");
 const limit=Math.floor(256/alphabet.length)*alphabet.length;
 let output="";
 while(output.length<length){
  const bytes=new Uint8Array(Math.max(16,length-output.length));
  crypto.getRandomValues(bytes);
  for(const byte of bytes){if(byte<limit&&output.length<length)output+=alphabet[byte%alphabet.length];}
 }
 return output;
}
const conversion={
 "km-mi":value=>value*.6213711922,"mi-km":value=>value/ .6213711922,
 "m-ft":value=>value*3.280839895,"ft-m":value=>value/3.280839895,
 "kg-lb":value=>value*2.2046226218,"lb-kg":value=>value/2.2046226218,
 "c-f":value=>value*9/5+32,"f-c":value=>(value-32)*5/9,"c-k":value=>value+273.15,
 "l-gal":value=>value*.2641720524,"ml-oz":value=>value/29.5735295625,
 "mb-mib":value=>value*1000000/1048576,"gb-gib":value=>value*1000000000/1073741824
};
function unitResult(value,key){
 const fn=conversion[key];if(!fn)throw new Error("Select a supported unit conversion.");
 const result=fn(value);if(!Number.isFinite(result))throw new Error("Enter a valid number.");
 return String(Number(result.toFixed(Math.abs(result)<1?6:4)));
}
export function runTextTool(id,value,param,language="en"){
 const pt=language==="pt",t=(en,ptText)=>pt?ptText:en;
 if(id==="text-word-counter"){
  const words=wordCount(value),characters=[...value].length,withoutSpaces=[...value.replace(/\s/g,"")].length;
  const lines=value?value.split(/\r\n|\r|\n/).length:0;
  const paragraphs=value.trim()?value.trim().split(/\n\s*\n/).length:0;
  const minutes=Math.max(1,Math.ceil(words/200));
  return {text:t("Words: ","Palavras: ")+words+"\n"+t("Characters: ","Caracteres: ")+characters+"\n"+t("Characters without spaces: ","Caracteres sem espaços: ")+withoutSpaces+"\n"+t("Lines: ","Linhas: ")+lines+"\n"+t("Paragraphs: ","Parágrafos: ")+paragraphs+"\n"+t("Estimated reading time: ","Tempo estimado de leitura: ")+minutes+" min"};
 }
 if(id==="text-case-converter"){
  const words=splitWords(value),mode=param("a")||"upper";
  const lower=value.toLocaleLowerCase();
  const title=lower.replace(/(^|[\s-])(\p{L})/gu,(_,space,letter)=>space+letter.toLocaleUpperCase());
  const sentence=lower.replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu,match=>match.toLocaleUpperCase());
  const firstUpper=text=>text?text[0].toLocaleUpperCase()+text.slice(1).toLocaleLowerCase():"";
  const result=mode==="upper"?value.toLocaleUpperCase():
   mode==="lower"?lower:mode==="title"?title:mode==="sentence"?sentence:
   mode==="camel"?words.map((word,index)=>index?firstUpper(word):word.toLocaleLowerCase()).join(""):
   mode==="pascal"?words.map(firstUpper).join(""):
   mode==="snake"?words.map(word=>word.toLocaleLowerCase()).join("_"):
   mode==="kebab"?words.map(word=>word.toLocaleLowerCase()).join("-"):
   words.map(word=>word.toLocaleUpperCase()).join("_");
  return {text:result};
 }
 if(id==="text-find-replace"){
  const find=param("a");if(!find)throw new Error(t("Enter the text to find.","Introduz o texto que queres localizar."));
  const flags=param("c")==="sensitive"?"g":"gi";
  const pattern=new RegExp((param("d")==="true"?"\\b":"")+escapeRegex(find)+(param("d")==="true"?"\\b":""),flags);
  const matches=value.match(new RegExp(pattern.source,flags));
  const replacement=value.replace(pattern,()=>param("b"));
  return {text:replacement,note:t("Matches found: ","Correspondências: ")+(matches?.length||0)};
 }
 if(id==="json-formatter"){
  let parsed;
  try{parsed=JSON.parse(value);}catch(error){throw new Error(t("Invalid JSON: ","JSON inválido: ")+error.message);}
  const indent=param("b")==="tab"?"\t":Number(param("b"))||2;
  return {text:JSON.stringify(parsed,null,param("a")==="minified"?0:indent)};
 }
 if(id==="base64-toolkit"){
  try{return {text:param("a")==="decode"?decodeBase64(value):encodeBase64(value)};}
  catch(error){throw new Error(param("a")==="decode"?t("Invalid Base64 or UTF-8 input.","Base64 ou texto UTF-8 inválido."):error.message);}
 }
 if(id==="unit-converter"){
  const number=Number(param("a"));if(!Number.isFinite(number))throw new Error(t("Enter a valid number.","Introduz um número válido."));
  return {text:unitResult(number,param("b"))};
 }
 if(id==="password-generator"){
  const length=Math.max(8,Math.min(128,Number(param("a"))||20));
  return {text:randomPassword(length,{upper:param("b")==="true",lower:param("c")==="true",numbers:param("d")==="true",symbols:param("e")==="true"})};
 }
 throw new Error(t("This tool is not available.","Esta ferramenta não está disponível."));
}
