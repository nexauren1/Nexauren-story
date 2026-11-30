export function renderSitePage(pathname,language,activeCatalog,translations){
  const SITE="https://nexaurenstory.com";
  const esc=(v="")=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const en=translations;
  const english=v=>en[v]||v;
  const prefix=lang=>lang==="pt"?"/pt":"";
  const active=activeCatalog;
  const cats=active.categories,tools=active.tools;



  const lang=language==="pt"?"pt":"en";
  const normalized=String(pathname||"/").replace(/\/+$/,"")||"/";
  const localPath=lang==="pt"
    ? (normalized==="/pt" ? "/" : normalized.startsWith("/pt/") ? normalized.slice(3)||"/" : normalized)
    : normalized;

  if(localPath==="/tools")return directory(lang);
  if(localPath==="/apps")return appDirectory(lang);
  if(localPath==="/account")return accountPage(lang);
  const infoSlug=localPath.slice(1);
  if(["about","contact","privacy","terms"].includes(infoSlug)&&localPath==="/"+infoSlug)return infoPage(infoSlug,lang);

  if(localPath.startsWith("/tools/")){
    const category=cats.find(item=>localPath==="/tools/"+item.id);
    if(category)return categoryPage(category,lang);
    const tool=tools.find(item=>item.path===localPath);
    if(!tool)return null;
    const authoredPages=new Set(["dynamic-qr-code-generator-free","qr-code-generator","qr-code-scanner","uid-generator","wifi-qr-code-generator"]);
    if(authoredPages.has(tool.id))return null;
    return toolPage(tool,lang);
  }
  return null;
}
