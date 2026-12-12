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

 if(id==="json-minifier"||id==="json-validator"){
  let parsed;
  try{parsed=JSON.parse(value);}catch(error){throw new Error(t("Invalid JSON: ","JSON inválido: ")+error.message);}
  if(id==="json-minifier")return {text:JSON.stringify(parsed)};
  const kind=Array.isArray(parsed)?"array":parsed===null?"null":typeof parsed;
  return {text:t("Valid JSON.\\nRoot type: ","JSON válido.\\nTipo principal: ")+kind+"\\n"+t("Characters: ","Caracteres: ")+value.length};
 }
 if(id==="jwt-decoder"){
  const parts=value.trim().split(".");
  if(parts.length!==3)throw new Error(t("Enter a JWT with three dot-separated parts.","Introduz um JWT com três partes separadas por pontos."));
  const decodePart=part=>{
   let encoded=part.replace(/-/g,"+").replace(/_/g,"/");
   encoded+="=".repeat((4-encoded.length%4)%4);
   const binary=atob(encoded),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  };
  let header,payload;
  try{header=JSON.parse(decodePart(parts[0]));payload=JSON.parse(decodePart(parts[1]));}
  catch(error){throw new Error(t("The JWT header or payload is not valid Base64URL JSON.","O cabeçalho ou payload JWT não contém JSON Base64URL válido.")+" "+error.message);}
  return {text:"HEADER\\n"+JSON.stringify(header,null,2)+"\\n\\nPAYLOAD\\n"+JSON.stringify(payload,null,2)+"\\n\\n"+t("Security note: the signature has not been verified.","Nota de segurança: a assinatura não foi verificada.")};
 }
 if(id==="regex-tester"){
  const pattern=param("a");if(!pattern)throw new Error(t("Enter a regular expression.","Introduz uma expressão regular."));
  const flags=param("b")||"g";
  let regex;
  try{regex=new RegExp(pattern,flags.includes("g")?flags:flags+"g");}
  catch(error){throw new Error(t("Invalid regular expression: ","Expressão regular inválida: ")+error.message);}
  const matches=[];let match;
  while((match=regex.exec(value))!==null&&matches.length<200){
   matches.push((matches.length+1)+". "+JSON.stringify(match[0])+" — "+t("index ","posição ")+match.index);
   if(match[0]==="")regex.lastIndex++;
  }
  return {text:matches.length?matches.join("\\n"):t("No matches found.","Nenhuma correspondência encontrada.")+"\\n"+t("Matches: ","Correspondências: ")+matches.length};
 }
 if(id==="timestamp-converter"){
  const raw=value.trim();if(!/^-?\\d+(?:\\.\\d+)?$/.test(raw))throw new Error(t("Enter a valid Unix timestamp.","Introduz um Unix timestamp válido."));
  const input=Number(raw),date=new Date(param("a")==="ms"?input:input*1000);
  if(!Number.isFinite(date.getTime()))throw new Error(t("Timestamp is outside the supported date range.","O timestamp está fora do intervalo de datas suportado."));
  return {text:"ISO 8601: "+date.toISOString()+"\\nUTC: "+date.toUTCString()+"\\nUnix seconds: "+Math.floor(date.getTime()/1000)+"\\nUnix milliseconds: "+date.getTime()};
 }
 if(id==="url-parser"){
  const raw=value.trim();if(!raw)throw new Error(t("Enter a URL to inspect.","Introduz um URL para analisar."));
  let url;try{url=new URL(raw.includes("://")?raw:"https://"+raw);}catch{throw new Error(t("This URL could not be parsed.","Não foi possível analisar este URL."));}
  const query=[...url.searchParams.entries()].map(([key,val])=>key+" = "+val);
  return {text:"Full URL: "+url.href+"\\nProtocol: "+url.protocol+"\\nHost: "+url.host+"\\nHostname: "+url.hostname+"\\nPort: "+(url.port||"—")+"\\nPath: "+url.pathname+"\\nSearch: "+(url.search||"—")+"\\nFragment: "+(url.hash||"—")+"\\nUsername: "+(url.username||"—")+"\\nPassword: "+(url.password?"(present)":"—")+"\\n\\nQuery parameters:\\n"+(query.join("\\n")||"—")};
 }
 if(id==="html-escape"){
  const mode=param("a")||"encode";
  if(mode==="decode"){
   const entities={"amp":"&","lt":"<","gt":">","quot":"\\"","apos":"'","nbsp":" "};
   const decoded=value.replace(/&(#x[0-9a-f]+|#\\d+|[a-z]+);/gi,(full,entity)=>{
    if(entity[0]==="#"){const hex=entity[1].toLowerCase()==="x";const point=parseInt(entity.slice(hex?2:1),hex?16:10);try{return String.fromCodePoint(point);}catch{return full;}}
    return entities[entity.toLowerCase()]??full;
   });
   return {text:decoded};
  }
  return {text:value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")};
 }
 if(id==="css-minifier"){
  let output="",quote="",escaped=false,space=false;
  for(let i=0;i<value.length;i++){
   const ch=value[i],next=value[i+1]||"";
   if(quote){
    output+=ch;
    if(escaped)escaped=false;else if(ch==="\\\\")escaped=true;else if(ch===quote)quote="";
    continue;
   }
   if(ch==="/"&&next==="*"){
    i+=2;while(i<value.length&&!(value[i]==="*"&&value[i+1]==="/"))i++;
    i++;space=true;continue;
   }
   if(ch==="'"||ch==='"'){if(space&&/[\\w#.)%\\]]/.test(output.at(-1)||""))output+=" ";space=false;quote=ch;output+=ch;continue;}
   if(/\\s/.test(ch)){space=true;continue;}
   const punctuation=/[{}:;,>+~]/.test(ch);
   const prev=output.at(-1)||"";
   if(space&&!punctuation&&prev&&!/[{(:,>+~]$/.test(prev)&&/[\\w#.(%-]/.test(ch))output+=" ";
   if(punctuation)output=output.replace(/\\s+$/,"");
   output+=ch;space=false;
  }
  output=output.replace(/;}/g,"}").trim();
  return {text:output};
 }
 if(id==="csv-validator"){
  const delimiter=param("a")==="tab"?"\\t":param("a")==="semicolon"?";":",";
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<value.length;i++){
   const ch=value[i],next=value[i+1]||"";
   if(quoted){if(ch==='"'&&next==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;continue;}
   if(ch==='"'){if(field.length)throw new Error(t("Unexpected quote inside an unquoted CSV field.","Aspas inesperadas dentro de um campo CSV sem aspas."));quoted=true;}
   else if(ch===delimiter){row.push(field);field="";}
   else if(ch==="\\n"||ch==="\\r"){if(ch==="\\r"&&next==="\\n")i++;row.push(field);field="";if(row.some(cell=>cell.trim()!==""))rows.push(row);row=[];}
   else field+=ch;
  }
  if(quoted)throw new Error(t("CSV contains an unclosed quoted field.","O CSV contém um campo com aspas por fechar."));
  row.push(field);if(row.some(cell=>cell.trim()!==""))rows.push(row);
  if(!rows.length)throw new Error(t("Paste CSV data to validate.","Cola dados CSV para validar."));
  const columns=rows[0].length,invalid=rows.map((cells,index)=>({line:index+1,count:cells.length})).filter(item=>item.count!==columns);
  return {text:(invalid.length?t("CSV needs attention.","O CSV precisa de correção."):t("CSV structure looks consistent.","A estrutura CSV parece consistente."))+"\\n"+t("Rows: ","Linhas: ")+rows.length+"\\n"+t("Columns in first row: ","Colunas na primeira linha: ")+columns+"\\n"+t("Rows with different column counts: ","Linhas com número de colunas diferente: ")+(invalid.length?invalid.map(x=>x.line+" ("+x.count+")").join(", "):"0")};
 }
 if(id==="text-cleaner"){
  const result=value.replace(/\\r\\n?/g,"\\n").split("\\n").map(line=>line.replace(/[\\t\\f\\v ]+/g," ").trim()).filter(Boolean).join("\\n");
  return {text:result};
 }
 if(id==="text-sort-lines"){
  const lines=value.replace(/\\r\\n?/g,"\\n").split("\\n");
  lines.sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"})*(param("a")==="desc"?-1:1));
  return {text:lines.join("\\n")};
 }
 if(id==="text-unique-lines"){
  const seen=new Set(),lines=value.replace(/\\r\\n?/g,"\\n").split("\\n").filter(line=>{const key=line.trim().toLocaleLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
  return {text:lines.join("\\n"),note:t("Unique lines: ","Linhas únicas: ")+lines.length};
 }
 if(id==="url-encoder")return {text:encodeURIComponent(value)};
 if(id==="url-decoder"){try{return {text:decodeURIComponent(value.replace(/\\+/g,"%20"))};}catch{throw new Error(t("Invalid URL-encoded text.","Texto codificado para URL inválido."));}}
 if(id==="text-to-binary"){
  return {text:[...new TextEncoder().encode(value)].map(byte=>byte.toString(2).padStart(8,"0")).join(" ")};
 }
 if(id==="binary-to-text"){
  const groups=value.trim().split(/[\\s,]+/).filter(Boolean);
  if(!groups.length||groups.some(group=>!/^[01]{8}$/.test(group)))throw new Error(t("Enter 8-bit binary groups separated by spaces.","Introduz grupos binários de 8 bits separados por espaços."));
  try{return {text:new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(groups,group=>parseInt(group,2)))};}
  catch{throw new Error(t("The binary bytes are not valid UTF-8 text.","Os bytes binários não representam texto UTF-8 válido."));}
 }
 if(id==="uuid-generator"){
  const count=Math.max(1,Math.min(50,Number(param("a"))||1)),items=[];
  for(let i=0;i<count;i++){
   if(crypto.randomUUID)items.push(crypto.randomUUID());
   else{const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=[...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");items.push(h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20));}
  }
  return {text:items.join("\\n")};
 }
 if(id==="lorem-generator"){
  const paragraphs=Math.max(1,Math.min(10,Number(param("a"))||2)),count=Math.max(20,Math.min(250,Number(param("b"))||60));
  const words="lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat".split(" ");
  const output=[];
  for(let p=0;p<paragraphs;p++){const part=[];for(let i=0;i<count;i++)part.push(words[(p*17+i)%words.length]);part[0]=part[0][0].toUpperCase()+part[0].slice(1);output.push(part.join(" ")+".");}
  return {text:output.join("\\n\\n")};
 }
 if(id==="percentage-calculator"){
  const amount=Number(param("a")),rate=Number(param("b"));
  if(!Number.isFinite(amount)||!Number.isFinite(rate))throw new Error(t("Enter valid numbers.","Introduz números válidos."));
  const result=amount*rate/100;
  return {text:rate+"% "+t("of","de")+" "+amount+" = "+Number(result.toFixed(8))};
 }
 if(id==="percentage-change"){
  const oldValue=Number(param("a")),newValue=Number(param("b"));
  if(!Number.isFinite(oldValue)||!Number.isFinite(newValue)||oldValue===0)throw new Error(t("Enter valid values. The original value cannot be zero.","Introduz valores válidos. O valor inicial não pode ser zero."));
  const change=((newValue-oldValue)/Math.abs(oldValue))*100;
  return {text:(change>0?"+":"")+Number(change.toFixed(4))+"%\\n"+(change>0?t("Increase","Aumento"):change<0?t("Decrease","Redução"):t("No change","Sem alteração"))+"\\n"+t("Difference: ","Diferença: ")+(newValue-oldValue)};
 }

 throw new Error(t("This tool is not available.","Esta ferramenta não está disponível."));
}
