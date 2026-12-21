const number = (value, label, pt, fallback = NaN) => {
  const n = value === "" || value == null ? fallback : Number(value);
  if (!Number.isFinite(n)) throw new Error(pt ? "Introduz um valor válido para " + label + "." : "Enter a valid value for " + label + ".");
  return n;
};
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const round = n => Number(n.toFixed(4));
const parseNumbers = value => {
  const values = String(value).split(/[\s,;]+/).filter(Boolean).map(Number);
  if (!values.length || values.some(n => !Number.isFinite(n))) throw new Error("Enter a list of valid numbers separated by spaces, commas or semicolons.");
  return values;
};
const cleanHex = value => {
  const hex = String(value || "").trim().replace(/^#/,"");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) throw new Error("Enter a valid 3- or 6-digit HEX color.");
  return "#" + (hex.length === 3 ? hex.split("").map(x=>x+x).join("") : hex).toUpperCase();
};
const hexRgb = hex => {
  const h = cleanHex(hex).slice(1);
  return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
};
const rgbHex = (r,g,b) => "#" + [r,g,b].map(x=>clamp(Math.round(x),0,255).toString(16).padStart(2,"0")).join("").toUpperCase();
const rgbHsl = (r,g,b) => {
  r/=255;g/=255;b/=255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0,s=0,l=(max+min)/2;
  if(d){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}
  return [h,s,l];
};
const hslRgb = (h,s,l) => {
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const v=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return v.map(n=>Math.round((n+m)*255));
};
const linear = c => {c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const luminance = rgb => .2126*linear(rgb[0])+.7152*linear(rgb[1])+.0722*linear(rgb[2]);
const contrast = (a,b) => {const x=luminance(hexRgb(a)),y=luminance(hexRgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const dateFrom = (value, pt, label) => {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||""))) throw new Error(pt?"Escolhe uma data válida para "+label+".":"Choose a valid date for "+label+".");
  const d=new Date(value+"T00:00:00.000Z");
  if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==value)throw new Error("Invalid calendar date.");
  return d;
};
const dateISO = d => d.toISOString().slice(0,10);
const fmt = (en,pt,language) => language==="pt"?pt:en;
const csvParse = (value, delimiter) => {
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<value.length;i++){
    const ch=value[i],next=value[i+1]||"";
    if(quoted){if(ch==='"'&&next==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;continue;}
    if(ch==='"'){if(field.length)throw new Error("Unexpected quote in CSV field.");quoted=true;}
    else if(ch===delimiter){row.push(field);field="";}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&next==="\n")i++;row.push(field);field="";if(row.some(x=>x!==""))rows.push(row);row=[];}
    else field+=ch;
  }
  if(quoted)throw new Error("CSV contains an unclosed quoted field.");
  row.push(field);if(row.some(x=>x!==""))rows.push(row);
  if(!rows.length)throw new Error("Paste CSV data first.");
  return rows;
};
const csvCell = value => {
  const s=String(value??"");
  return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
};
const dateAdd = (d,days) => {const out=new Date(d);out.setUTCDate(out.getUTCDate()+days);return out;};
const isoWeek = source => {
  const d=new Date(Date.UTC(source.getUTCFullYear(),source.getUTCMonth(),source.getUTCDate()));
  d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));
  const yearStart=new Date(Date.UTC(d.getUTCFullYear(),0,1));
  return {year:d.getUTCFullYear(),week:Math.ceil((((d-yearStart)/86400000)+1)/7)};
};
const randomInt = (min,max) => {
  if(max<min)throw new Error("The maximum must be greater than or equal to the minimum.");
  const range=max-min+1;
  if(range>0x100000000)throw new Error("Choose a range smaller than 4,294,967,296.");
  const limit=Math.floor(0x100000000/range)*range;
  const bytes=new Uint32Array(1);
  let n;
  do{crypto.getRandomValues(bytes);n=bytes[0];}while(n>=limit);
  return min+(n%range);
};

export async function runRestoredTool(id,value,param,language="en"){
  const pt=language==="pt",t=(en,ptText)=>pt?ptText:en;
  const p=key=>String(param(key)??"").trim();
  const n=(key,label, fallback=NaN)=>number(p(key),label,pt,fallback);
  if(id==="text-reverse-lines")return {text:String(value).replace(/\r\n?/g,"\n").split("\n").reverse().join("\n")};
  if(id==="text-slug"){
    const slug=String(value).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()
      .replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").replace(/-{2,}/g,"-");
    if(!slug)throw new Error(t("Enter a title or phrase to convert into a URL slug.","Introduz um título ou frase para converter num slug."));
    return {text:slug};
  }
  if(id==="csv-to-json"){
    const delimiter=p("a")==="semicolon"?";":p("a")==="tab"?"\t":",";
    const rows=csvParse(value,delimiter),hasHeaders=p("b")==="true";
    const headers=hasHeaders?rows.shift():null;
    const result=rows.map(row=>{
      if(!headers)return row;
      return Object.fromEntries(headers.map((key,index)=>[key||"column_"+(index+1),row[index]??""]));
    });
    if(headers&&rows.some(row=>row.length>headers.length))throw new Error(t("Some rows contain more values than the header.","Algumas linhas têm mais valores do que o cabeçalho."));
    return {text:JSON.stringify(result,null,2)};
  }
  if(id==="json-to-csv"){
    let parsed;try{parsed=JSON.parse(value);}catch(e){throw new Error(t("Invalid JSON: ","JSON inválido: ")+e.message);}
    if(!Array.isArray(parsed)||!parsed.length)throw new Error(t("Provide a non-empty JSON array.","Introduz um array JSON que não esteja vazio."));
    if(parsed.some(x=>x===null||typeof x!=="object"))throw new Error(t("Every array item must be an object or array.","Cada elemento do array deve ser um objecto ou array."));
    const delimiter=p("a")==="semicolon"?";":p("a")==="tab"?"\t":",";
    const headers=[...new Set(parsed.flatMap(row=>Array.isArray(row)?row.map((_,i)=>String(i+1)):Object.keys(row)))];
    const rows=[headers,...parsed.map(row=>headers.map((key,index)=>Array.isArray(row)?row[index]??"":row[key]??""))];
    return {text:rows.map(row=>row.map(csvCell).join(delimiter)).join("\r\n")};
  }
  if(id==="sha256-generator"){
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(value)));
    return {text:[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("")};
  }
  if(id==="random-number-generator"){
    const min=Math.ceil(n("a",t("minimum","mínimo"),1)),max=Math.floor(n("b",t("maximum","máximo"),100));
    const count=clamp(Math.floor(n("c",t("quantity","quantidade"),1)),1,100);
    if(max<min)throw new Error(t("Maximum must be greater than or equal to minimum.","O máximo deve ser igual ou superior ao mínimo."));
    return {text:Array.from({length:count},()=>randomInt(min,max)).join("\n")};
  }
  if(id==="username-generator"){
    const base=p("a").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,18)||"user";
    const count=clamp(Math.floor(n("b",t("quantity","quantidade"),8)),1,30);
    const suffixes=["nova","pixel","orbit","wave","spark","north","studio","flow","cloud","echo"];
    return {text:Array.from({length:count},()=>base+suffixes[randomInt(0,suffixes.length-1)]+randomInt(10,999)).join("\n")};
  }
  if(id==="hex-generator"){
    const length=clamp(Math.floor(n("a",t("length","comprimento"),12)),2,128),bytes=new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return {text:[...bytes].map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,length).toUpperCase()};
  }
  if(id==="css-gradient-generator"){
    const c1=cleanHex(p("a")||"#1D4ED8"),c2=cleanHex(p("b")||"#9333EA"),angle=clamp(n("c","angle",135),0,360);
    return {text:"background: linear-gradient("+angle+"deg, "+c1+", "+c2+");"};
  }
  if(id==="html-starter-generator"){
    const title=p("a")||"My page",lang=p("b")||"en",description=p("c")||"A simple web page.";
    const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return {text:'<!doctype html>\n<html lang="'+esc(lang)+'">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <meta name="description" content="'+esc(description)+'">\n  <title>'+esc(title)+'</title>\n</head>\n<body>\n  <main>\n    <h1>'+esc(title)+'</h1>\n  </main>\n</body>\n</html>'};
  }
  if(id==="json-schema-generator"){
    let input;try{input=JSON.parse(value);}catch(e){throw new Error(t("Invalid JSON: ","JSON inválido: ")+e.message);}
    const infer=(v,depth=0)=>{
      if(depth>8)return {};
      if(v===null)return {type:["null"]};
      if(Array.isArray(v)){
        const types=[...new Set(v.map(x=>infer(x,depth+1).type?.[0]||infer(x,depth+1).type||"object"))];
        const itemSchema=v.length?infer(v[0],depth+1):{};
        return {type:"array",items:itemSchema};
      }
      if(typeof v==="object"){
        const properties={};for(const [k,val] of Object.entries(v))properties[k]=infer(val,depth+1);
        return {type:"object",properties,required:Object.keys(v),additionalProperties:false};
      }
      return {type:typeof v==="number"?(Number.isInteger(v)?"integer":"number"):typeof v};
    };
    return {text:JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",...infer(input)},null,2)};
  }
  if(id==="discount-calculator"||id==="vat-calculator"){
    const amount=n("a",t("amount","valor")),rate=n("b",t("rate","taxa"));
    if(amount<0||rate<0)throw new Error(t("Values cannot be negative.","Os valores não podem ser negativos."));
    const part=amount*rate/100,total=id==="discount-calculator"?amount-part:amount+part;
    return {text:(id==="discount-calculator"?t("Original price: ","Preço original: "):t("Amount before VAT: ","Valor sem IVA: "))+round(amount)+"\n"+
      (id==="discount-calculator"?t("Discount: ","Desconto: "):"VAT / IVA: ")+round(part)+" ("+rate+"%)\n"+
      (id==="discount-calculator"?t("Final price: ","Preço final: "):t("Total including VAT: ","Total com IVA: "))+round(total)};
  }
  if(id==="rule-of-three"){
    const a=n("a","A"),b=n("b","B"),c=n("c","C");
    if(a===0)throw new Error(t("A cannot be zero.","A não pode ser zero."));
    return {text:"A : B = C : X\n"+a+" : "+b+" = "+c+" : "+round(b*c/a)+"\nX = "+round(b*c/a)};
  }
  if(id==="average-calculator"){
    const nums=parseNumbers(value),sorted=[...nums].sort((a,b)=>a-b),sum=nums.reduce((a,b)=>a+b,0),mid=Math.floor(sorted.length/2);
    const median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
    return {text:t("Count: ","Quantidade: ")+nums.length+"\n"+t("Sum: ","Soma: ")+round(sum)+"\n"+t("Mean: ","Média: ")+round(sum/nums.length)+"\n"+t("Median: ","Mediana: ")+round(median)};
  }
  if(id==="simple-interest"||id==="compound-interest"){
    const principal=n("a",t("principal","capital")),rate=n("b",t("annual rate","taxa anual")),years=n("c",t("years","anos"));
    if(principal<0||rate<0||years<0)throw new Error(t("Values cannot be negative.","Os valores não podem ser negativos."));
    const frequency=id==="compound-interest"?clamp(Math.floor(n("d","frequency",12)),1,365):1;
    const interest=id==="simple-interest"?principal*(rate/100)*years:principal*((1+rate/100/frequency)**(frequency*years)-1);
    return {text:t("Principal: ","Capital: ")+round(principal)+"\n"+t("Interest: ","Juros: ")+round(interest)+"\n"+t("Final amount: ","Montante final: ")+round(principal+interest)+(id==="compound-interest"?"\n"+t("Compounding periods per year: ","Capitalizações por ano: ")+frequency:"")};
  }
  if(id==="bill-splitter"){
    const total=n("a",t("bill total","total da conta")),people=Math.floor(n("b",t("number of people","número de pessoas"))),tip=clamp(n("c",t("tip percentage","gorjeta"),0),0,100);
    if(total<0||people<1||people>1000)throw new Error(t("Enter a non-negative total and 1–1000 people.","Introduz um total não negativo e entre 1 e 1000 pessoas."));
    const tipAmount=total*tip/100,grand=total+tipAmount;
    return {text:t("Bill: ","Conta: ")+round(total)+"\n"+t("Tip: ","Gorjeta: ")+round(tipAmount)+" ("+tip+"%)\n"+t("Total: ","Total: ")+round(grand)+"\n"+t("People: ","Pessoas: ")+people+"\n"+t("Each person pays: ","Cada pessoa paga: ")+round(grand/people)};
  }
  if(id==="hex-to-rgb"){
    const rgb=hexRgb(p("a"));
    return {text:"HEX: "+cleanHex(p("a"))+"\nRGB: rgb("+rgb.join(", ")+")\nR: "+rgb[0]+"\nG: "+rgb[1]+"\nB: "+rgb[2]};
  }
  if(id==="rgb-to-hex"){
    const rgb=[n("a","red",0),n("b","green",0),n("c","blue",0)];
    if(rgb.some(x=>x<0||x>255))throw new Error(t("RGB channels must be between 0 and 255.","Os canais RGB devem estar entre 0 e 255."));
    return {text:"HEX: "+rgbHex(...rgb)+"\nRGB: rgb("+rgb.map(Math.round).join(", ")+")"};
  }
  if(id==="contrast-checker"){
    const fg=cleanHex(p("a")||"#111111"),bg=cleanHex(p("b")||"#FFFFFF"),ratio=contrast(fg,bg);
    return {text:"Text: "+fg+"\nBackground: "+bg+"\nContrast ratio: "+ratio.toFixed(2)+":1\nWCAG AA normal text: "+(ratio>=4.5?"PASS":"FAIL")+"\nWCAG AA large text: "+(ratio>=3?"PASS":"FAIL")+"\nWCAG AAA normal text: "+(ratio>=7?"PASS":"FAIL")};
  }
  if(id==="complementary-color"||id==="analogous-palette"){
    const base=cleanHex(p("a")||"#2563EB"),hsl=rgbHsl(...hexRgb(base));
    const hues=id==="complementary-color"?[(hsl[0]+180)%360]:[(hsl[0]+330)%360,hsl[0],(hsl[0]+30)%360];
    const colors=hues.map(h=>rgbHex(...hslRgb(h,hsl[1],hsl[2])));
    return {text:"Base: "+base+"\n"+(id==="complementary-color"?"Complementary: ":"Analogous palette: ")+colors.join("\n")};
  }
  if(id==="gradient-css"){
    const c1=cleanHex(p("a")||"#2563EB"),c2=cleanHex(p("b")||"#7C3AED"),type=p("c")||"linear",direction=p("d")||"to right";
    return {text:"background: "+(type==="radial"?"radial-gradient(circle, "+c1+", "+c2+")":"linear-gradient("+direction+", "+c1+", "+c2+")")+";"};
  }
  if(id==="color-mixer"){
    const a=hexRgb(p("a")||"#000000"),b=hexRgb(p("b")||"#FFFFFF");
    const mixed=a.map((x,i)=>Math.round((x+b[i])/2));
    return {text:"HEX: "+rgbHex(...mixed)+"\nRGB: rgb("+mixed.join(", ")+")"};
  }
  if(id==="random-color"){
    const rgb=[randomInt(0,255),randomInt(0,255),randomInt(0,255)];
    return {text:"HEX: "+rgbHex(...rgb)+"\nRGB: rgb("+rgb.join(", ")+")"};
  }
  if(id==="alpha-color"){
    const rgb=hexRgb(p("a")||"#2563EB"),alpha=clamp(n("b","opacity",100),0,100)/100;
    return {text:"RGBA: rgba("+rgb.join(", ")+", "+alpha+")\nHEX: "+rgbHex(...rgb)+Math.round(alpha*255).toString(16).padStart(2,"0").toUpperCase()};
  }
  if(id==="text-color-picker"){
    const bg=cleanHex(p("a")||"#FFFFFF"),black=contrast("#000000",bg),white=contrast("#FFFFFF",bg),chosen=black>=white?"#000000":"#FFFFFF";
    return {text:"Background: "+bg+"\nSuggested text: "+chosen+"\nContrast ratio: "+Math.max(black,white).toFixed(2)+":1\nWCAG AA normal text: "+(Math.max(black,white)>=4.5?"PASS":"FAIL")};
  }
  if(id==="date-difference"){
    const a=dateFrom(p("a"),pt,"start date"),b=dateFrom(p("b"),pt,"end date"),days=Math.abs((b-a)/86400000);
    return {text:t("Start: ","Início: ")+dateISO(a)+"\n"+t("End: ","Fim: ")+dateISO(b)+"\n"+t("Difference: ","Diferença: ")+days+" "+t("days","dias")+"\n"+t("Weeks: ","Semanas: ")+(days/7).toFixed(2)};
  }
  if(id==="date-add-days"||id==="date-subtract-days"){
    const d=dateFrom(p("a"),pt,"date"),days=Math.trunc(n("b","days"));
    return {text:t("Original date: ","Data original: ")+dateISO(d)+"\n"+t("Result: ","Resultado: ")+dateISO(dateAdd(d,id==="date-add-days"?days:-days))};
  }
  if(id==="date-to-iso"){
    const d=dateFrom(p("a"),pt,"date");
    return {text:"ISO 8601: "+d.toISOString()+"\nUTC date: "+d.toUTCString()+"\nUnix timestamp: "+Math.floor(d.getTime()/1000)};
  }
  if(id==="unix-time"){
    const now=Date.now();
    return {text:"Unix seconds: "+Math.floor(now/1000)+"\nUnix milliseconds: "+now+"\nUTC: "+new Date(now).toISOString()};
  }
  if(id==="age-calculator"){
    const birth=dateFrom(p("a"),pt,"birth date"),reference=dateFrom(p("b")||new Date().toISOString().slice(0,10),pt,"reference date");
    if(birth>reference)throw new Error(t("Birth date cannot be after the reference date.","A data de nascimento não pode ser posterior à data de referência."));
    let years=reference.getUTCFullYear()-birth.getUTCFullYear(),months=reference.getUTCMonth()-birth.getUTCMonth(),days=reference.getUTCDate()-birth.getUTCDate();
    if(days<0){months--;const prevMonth=new Date(Date.UTC(reference.getUTCFullYear(),reference.getUTCMonth(),0));days+=prevMonth.getUTCDate();}
    if(months<0){years--;months+=12;}
    return {text:t("Age: ","Idade: ")+years+" "+t("years","anos")+", "+months+" "+t("months","meses")+", "+days+" "+t("days","dias")};
  }
  if(id==="weekday-finder"){
    const d=dateFrom(p("a"),pt,"date");
    return {text:new Intl.DateTimeFormat(pt?"pt-PT":"en-GB",{weekday:"long",timeZone:"UTC"}).format(d)+"\n"+dateISO(d)};
  }
  if(id==="days-in-month"){
    const year=Math.floor(n("a","year")),month=Math.floor(n("b","month"));
    if(year<1||year>9999||month<1||month>12)throw new Error(t("Enter a year from 1 to 9999 and a month from 1 to 12.","Introduz um ano entre 1 e 9999 e um mês entre 1 e 12."));
    return {text:new Date(Date.UTC(year,month,0)).getUTCDate()+" "+t("days","dias")};
  }
  if(id==="iso-week"){
    const result=isoWeek(dateFrom(p("a"),pt,"date"));
    return {text:"ISO week: "+result.week+"\nWeek-year: "+result.year};
  }
  if(id==="time-converter"){
    const raw=p("a");
    const twelve=raw.match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i);
    let hours,minutes;
    if(twelve){hours=Number(twelve[1])%12+(twelve[3].toUpperCase()==="PM"?12:0);minutes=Number(twelve[2]);}
    else {const twenty=raw.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);if(!twenty)throw new Error(t("Enter a time such as 14:30 or 2:30 PM.","Introduz uma hora como 14:30 ou 2:30 PM."));hours=Number(twenty[1]);minutes=Number(twenty[2]);}
    const h12=hours%12||12,suffix=hours>=12?"PM":"AM";
    return {text:"24-hour: "+String(hours).padStart(2,"0")+":"+String(minutes).padStart(2,"0")+"\n12-hour: "+h12+":"+String(minutes).padStart(2,"0")+" "+suffix};
  }
  return null;
}
