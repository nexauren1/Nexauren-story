import { renderSitePage } from "./worker/pages.js";
import { handleDiscoverApi } from "./worker/discover/api.js";
import { renderDiscoverPage } from "./worker/discover/pages.js";

const FIREBASE_PROJECT = "nexauren-story-e8327";
const FIREBASE_API_KEY = "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw";
const VERSION = "2.4.0";
const STATIC_TOOL_PAGES = new Set([
  "dynamic-qr-code-generator-free",
  "qr-code-generator",
  "qr-code-scanner",
  "uid-generator",
  "wifi-qr-code-generator"
]);
const INFORMATION_PAGES = new Set(["about","contact","privacy","terms","cookies","faq","story","app-development","legal-notice"]);
let siteDataCache;

function json(data,status=200,extra={}) {
  const headers=new Headers({
    "content-type":"application/json; charset=utf-8",
    "cache-control":"no-store",
    "x-content-type-options":"nosniff"
  });
  for(const [key,value] of Object.entries(extra))headers.set(key,value);
  return new Response(JSON.stringify(data),{status,headers});
}

function decodeFirestoreValue(value) {
  if(!value||typeof value!=="object")return null;
  if("stringValue" in value)return value.stringValue;
  if("integerValue" in value)return Number(value.integerValue);
  if("doubleValue" in value)return Number(value.doubleValue);
  if("booleanValue" in value)return Boolean(value.booleanValue);
  if("timestampValue" in value)return value.timestampValue;
  if("nullValue" in value)return null;
  if("arrayValue" in value)return (value.arrayValue.values||[]).map(decodeFirestoreValue);
  if("mapValue" in value)return decodeFirestoreFields(value.mapValue.fields||{});
  return null;
}

function decodeFirestoreFields(fields) {
  return Object.fromEntries(Object.entries(fields||{}).map(([key,value])=>[key,decodeFirestoreValue(value)]));
}

async function getPublishedApps() {
  const endpoint="https://firestore.googleapis.com/v1/projects/"+FIREBASE_PROJECT+"/databases/(default)/documents:runQuery?key="+encodeURIComponent(FIREBASE_API_KEY);
  const queryBody={
    structuredQuery:{
      from:[{collectionId:"storeApps"}],
      where:{fieldFilter:{field:{fieldPath:"status"},op:"EQUAL",value:{stringValue:"published"}}}
    }
  };
  try {
    const response=await fetch(endpoint,{
      method:"POST",
      headers:{"content-type":"application/json","accept":"application/json"},
      body:JSON.stringify(queryBody)
    });
    if(!response.ok)return json({error:"catalog_unavailable",status:response.status},503);
    const rows=await response.json();
    const apps=(Array.isArray(rows)?rows:[])
      .filter(row=>row&&row.document&&row.document.fields)
      .map(row=>{
        const data=decodeFirestoreFields(row.document.fields);
        const id=String(row.document.name||"").split("/").pop();
        return {id,...data};
      })
      .filter(app=>app.status==="published");
    apps.sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured))||Number(a.sortOrder||99)-Number(b.sortOrder||99));
    return json(apps,200,{"cache-control":"public, max-age=20, stale-while-revalidate=40"});
  } catch {
    return json({error:"catalog_unavailable"},503);
  }
}

async function loadSiteData(env,origin){
  if(!siteDataCache){
    siteDataCache=Promise.all([
      env.ASSETS.fetch(new Request(new URL("/data/activeTools.json",origin))),
      env.ASSETS.fetch(new Request(new URL("/translations/en.json",origin)))
    ]).then(async([catalogResponse,translationResponse])=>{
      if(!catalogResponse.ok||!translationResponse.ok)throw new Error("Site data assets could not be loaded.");
      const [active,translations]=await Promise.all([catalogResponse.json(),translationResponse.json()]);
      return {active,translations};
    }).catch(error=>{siteDataCache=undefined;throw error;});
  }
  return siteDataCache;
}

function normalizePath(pathname){
  let path=String(pathname||"/");
  while(path.length>1&&path.endsWith("/"))path=path.slice(0,-1);
  return path;
}

function addSecurityHeaders(response,request) {
  const headers=new Headers(response.headers);
  headers.set("x-content-type-options","nosniff");
  headers.set("referrer-policy","strict-origin-when-cross-origin");
  headers.set("x-frame-options","SAMEORIGIN");
  headers.set("permissions-policy","camera=(self), microphone=(self), clipboard-read=(self), clipboard-write=(self)");
  const path=normalizePath(new URL(request.url).pathname);
  if(path.startsWith("/account")||path.startsWith("/pt/account")||path.startsWith("/api/")||path.startsWith("/r/")) {
    headers.set("cache-control","no-store");
  } else if(response.headers.get("content-type")?.includes("text/html")) {
    headers.set("cache-control","public, max-age=60, stale-while-revalidate=300");
  }
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

function routeForWorker(pathname){
  const normalized=normalizePath(pathname);
  const local=normalized==="/pt" ? "/" : normalized.startsWith("/pt/") ? normalized.slice(3)||"/" : normalized;
  const informationSlug=local.startsWith("/")?local.slice(1):local;
  if(["/tools","/apps","/account"].includes(local)||INFORMATION_PAGES.has(informationSlug))return true;
  if(local.startsWith("/tools/")){
    const slug=local.split("/")[2]||"";
    return !STATIC_TOOL_PAGES.has(slug);
  }
  return false;
}

function htmlResponse(html,request,status=200){
  const body=request.method==="HEAD"?null:html;
  return addSecurityHeaders(new Response(body,{status,headers:{
    "content-type":"text/html; charset=utf-8",
    "cache-control":"public, max-age=60, stale-while-revalidate=300"
  }}),request);
}

function discoverEscapeHtml(value){
  return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function discoverEscapeXml(value){
  return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));
}
function discoverParseJson(value,fallback={}) {
  try{return JSON.parse(value||"{}");}catch{return fallback;}
}

function discoverTextHtml(value){
  return String(value??"").split(/\n{2,}/).map(paragraph=>
    "<p>"+discoverEscapeHtml(paragraph).replace(/\n/g,"<br>")+"</p>"
  ).join("");
}
function discoverDetailRows(details,language){
  const labels={
    platforms:language==="pt"?"Plataformas":"Platforms",
    application_category:language==="pt"?"Categoria da aplicação":"App category",
    version:language==="pt"?"Versão":"Version",
    minimum_requirements:language==="pt"?"Requisitos mínimos":"Minimum requirements",
    tool_purpose:language==="pt"?"Finalidade":"Purpose",
    supported_devices:language==="pt"?"Dispositivos compatíveis":"Supported devices",
    access_model:language==="pt"?"Acesso":"Access",
    artist_name:language==="pt"?"Artista":"Artist",
    release_type:language==="pt"?"Tipo de lançamento":"Release type",
    genre:language==="pt"?"Género":"Genre",
    author:language==="pt"?"Autor":"Author",
    format:language==="pt"?"Formato":"Format",
    publisher:language==="pt"?"Editora":"Publisher",
    product_kind:language==="pt"?"Tipo de produto":"Product type",
    brand:language==="pt"?"Marca":"Brand",
    model:language==="pt"?"Modelo":"Model",
    project_type:language==="pt"?"Tipo de projeto":"Project type",
    target_audience:language==="pt"?"Público-alvo":"Target audience",
    learning_objectives:language==="pt"?"Objetivos de aprendizagem":"Learning objectives",
    player_mode:language==="pt"?"Modo de jogo":"Player mode",
    age_rating:language==="pt"?"Classificação etária":"Age rating",
    art_form:language==="pt"?"Forma artística":"Art form",
    artist:language==="pt"?"Artista":"Artist",
    medium_style:language==="pt"?"Técnica ou estilo":"Medium or style"
  };
  return Object.entries(details||{}).filter(([key,value])=>
    key!=="primary_action_label"&&value!==null&&value!==""&&
    !(Array.isArray(value)&&!value.length)&&typeof value!=="boolean"
  ).map(([key,value])=>{
    const label=labels[key]||key.replaceAll("_"," ").replace(/\b\w/g,char=>char.toUpperCase());
    const text=Array.isArray(value)?value.join(", "):typeof value==="object"?JSON.stringify(value):String(value);
    return '<div class="discover-store-detail"><dt>'+discoverEscapeHtml(label)+'</dt><dd>'+discoverEscapeHtml(text)+'</dd></div>';
  }).join("");
}
async function discoverSeoConfig(db) {
  try {
    const row=await db.prepare("SELECT value_json FROM discover_settings WHERE setting_key='site.indexing' LIMIT 1").first();
    return discoverParseJson(row?.value_json, {public_indexing_enabled:false});
  } catch { return {public_indexing_enabled:false}; }
}
function discoverLanguageAlternates(pathname) {
  const path=pathname.replace(/^\/pt(?=\/)/,"");
  const clean=path||"/discover";
  return {
    en:"https://nexaurenstory.com"+clean,
    pt:"https://nexaurenstory.com/pt"+clean
  };
}
async function discoverPageMetadata(env,pathname) {
  const db=env.DISCOVER_DB;
  if(!db)return {};
  const indexing=await discoverSeoConfig(db);
  const indexingEnabled=indexing.public_indexing_enabled===true;
  const basePath=pathname.replace(/^\/pt(?=\/)/,"");
  const lang=pathname.startsWith("/pt/")?"pt":"en";
  const alternates=discoverLanguageAlternates(pathname);
  const escape=discoverEscapeHtml;

  const categoryMatch=basePath.match(/^\/discover\/categories\/([a-z0-9-]+)$/);
  if(categoryMatch) {
    const category=await db.prepare("SELECT id,slug,name_en,name_pt,description_en,description_pt,icon FROM discover_categories WHERE slug=? AND is_active=1 LIMIT 1")
      .bind(categoryMatch[1]).first();
    if(!category)return {notFound:true};
    const rows=await db.prepare("SELECT d.slug,d.title,d.short_description,d.item_type,d.language_code,cp.public_name AS creator_name,(SELECT m.asset_url FROM discovery_media m WHERE m.owner_type='discovery' AND m.owner_id=d.id AND m.media_role IN ('cover','logo') AND m.moderation_status='approved' ORDER BY CASE m.media_role WHEN 'cover' THEN 0 ELSE 1 END,m.position LIMIT 1) AS cover_url FROM discovery_categories dc JOIN discoveries d ON d.id=dc.discovery_id JOIN creator_profiles cp ON cp.id=d.creator_id WHERE dc.category_id=? AND d.status='published' AND d.visibility='public' AND cp.visibility='public' ORDER BY d.is_featured DESC,d.published_at DESC LIMIT 40")
      .bind(category.id).all();
    const items=Array.isArray(rows?.results)?rows.results:[];
    const name=lang==="pt"?category.name_pt:category.name_en;
    const categoryDescription=lang==="pt"?category.description_pt:category.description_en;
    const title=name+" | Nexauren Discover";
    const description=(categoryDescription||"").slice(0,250);
    const pagePrefix=lang==="pt"?"/pt":"";
    const iconGlyphs={laptop:"⌘",headphones:"♫",palette:"✳","book-open":"▤",clapperboard:"▶",store:"◇","graduation-cap":"✦","gamepad-2":"✧"};
    const cards=items.map(item=>{
      const media=item.cover_url?'<img loading="lazy" src="'+escape(item.cover_url)+'" alt="">':'<div class="discover-card-placeholder">'+escape((item.title||"N").slice(0,1).toUpperCase())+'</div>';
      return '<a class="discover-card" href="'+pagePrefix+'/discover/'+encodeURIComponent(item.slug)+'/"><div class="discover-card-media">'+media+'</div><div class="discover-card-body"><div class="discover-card-meta"><span class="discover-chip">'+escape(item.item_type.replaceAll("_"," "))+'</span></div><h3>'+escape(item.title)+'</h3><p>'+escape(item.short_description)+'</p><div class="discover-card-foot"><span>'+escape(item.creator_name||"")+'</span><span>'+(lang==="pt"?"Ver descoberta":"View discovery")+' ↗</span></div></div></a>';
    }).join("");
    const initialHtml='<section class="discover-category-page"><a class="discover-text-link" href="'+(lang==="pt"?"/pt":"")+'/discover/">← '+(lang==="pt"?"Todas as categorias":"All categories")+'</a><header class="discover-category-hero"><span class="discover-category-icon">'+escape(iconGlyphs[category.icon]||"✦")+'</span><div><span class="discover-eyebrow">'+(lang==="pt"?"Categoria":"Category")+'</span><h1>'+escape(name)+'</h1><p>'+escape(categoryDescription)+'</p></div></header><section class="discover-section"><div class="discover-section-head"><div><h2>'+(lang==="pt"?"Descobertas nesta categoria":"Discoveries in this category")+'</h2><p>'+items.length+' '+(lang==="pt"?"resultados":"results")+'</p></div></div><div class="discover-card-grid">'+(cards||'<div class="discover-empty">'+(lang==="pt"?"Ainda não existem descobertas publicadas nesta categoria.":"There are no published discoveries in this category yet.")+'</div>')+'</div></section></section>';
    const pageUrl=lang==="pt"?alternates.pt+"/categories/"+category.slug+"/":alternates.en+"/categories/"+category.slug+"/";
    return {
      title,description,image:"https://nexaurenstory.com/discover-social.svg",
      imageAlt:lang==="pt"?"Pré-visualização de categoria no Nexauren Discover":"Nexauren Discover category preview",
      canonical:pageUrl,
      alternateEn:alternates.en+"/categories/"+category.slug+"/",
      alternatePt:alternates.pt+"/categories/"+category.slug+"/",
      indexable:indexingEnabled,initialHtml,
      jsonLd:{"@context":"https://schema.org","@type":"CollectionPage","name":title,"description":description,"url":pageUrl,"numberOfItems":items.length}
    };
  }

  const creatorMatch=basePath.match(/^\/discover\/creators\/([a-z0-9-]+)$/);
  if(creatorMatch) {
    const creator=await db.prepare(`SELECT id,handle,account_kind,public_name,headline,biography,avatar_url,
      website_url,country_code,visibility,updated_at FROM creator_profiles
      WHERE handle=? AND visibility='public'
        AND EXISTS (SELECT 1 FROM discoveries d WHERE d.creator_id=creator_profiles.id AND d.status='published' AND d.visibility='public')
      LIMIT 1`).bind(creatorMatch[1]).first();
    if(!creator)return {notFound:true};
    const rows=await db.prepare(`SELECT d.slug,d.title,d.tagline,d.short_description,d.item_type,
      (SELECT asset_url FROM discovery_media m WHERE m.owner_type='discovery' AND m.owner_id=d.id
        AND m.media_role IN ('cover','logo') AND m.moderation_status='approved'
        ORDER BY CASE m.media_role WHEN 'cover' THEN 0 ELSE 1 END,m.position LIMIT 1) AS cover_url
      FROM discoveries d WHERE d.creator_id=? AND d.status='published' AND d.visibility='public'
      ORDER BY d.published_at DESC LIMIT 8`).bind(creator.id).all();
    const discoveries=Array.isArray(rows?.results)?rows.results:[];
    const title=(lang==="pt"?"Criador: ":"Creator: ")+creator.public_name+" | Nexauren Discover";
    const description=(creator.headline||creator.biography||"").slice(0,250);
    const listing=discoveries.map(item=>`<a class="discover-card" href="/discover/${encodeURIComponent(item.slug)}/"><div class="discover-card-body"><span class="discover-chip">${escape(item.item_type.replaceAll("_"," "))}</span><h3>${escape(item.title)}</h3><p>${escape(item.short_description)}</p></div></a>`).join("");
    const initialHtml=`<section class="discover-creator-hero">${creator.avatar_url?`<img class="discover-avatar" src="${escape(creator.avatar_url)}" alt="">`:'<span class="discover-avatar">N</span>'}<div><h1>${escape(creator.public_name)}</h1><p>${escape(creator.headline)}</p><p>@${escape(creator.handle)} · ${escape(creator.country_code||"")}</p></div></section><section class="discover-section"><div class="discover-section-head"><h2>${lang==="pt"?"Sobre":"About"}</h2></div><p class="discover-prose">${escape(creator.biography)}</p></section><section class="discover-section"><div class="discover-section-head"><h2>${lang==="pt"?"Criações publicadas":"Published creations"}</h2></div><div class="discover-card-grid">${listing||`<div class="discover-empty">${lang==="pt"?"Ainda não há criações publicadas.":"No published creations yet."}</div>`}</div></section>`;
    const pageUrl=lang==="pt"?alternates.pt+"/creators/"+creator.handle+"/":alternates.en+"/creators/"+creator.handle+"/";
    return {
      title,description,image:creator.avatar_url||"https://nexaurenstory.com/discover-social.svg",
      imageAlt:creator.avatar_url
        ? (lang==="pt"?"Perfil de "+creator.public_name:"Profile of "+creator.public_name)
        : "Nexauren Discover creator preview",
      canonical:pageUrl,
      alternateEn:alternates.en+"/creators/"+creator.handle+"/",
      alternatePt:alternates.pt+"/creators/"+creator.handle+"/",
      indexable:indexingEnabled,initialHtml,
      jsonLd:{
        "@context":"https://schema.org","@type":"ProfilePage",
        "name":title,"description":description,"url":pageUrl,
        "mainEntity":{
          "@type":creator.account_kind==="person"?"Person":"Organization",
          "name":creator.public_name,"description":description,
          ...(creator.website_url?{"url":creator.website_url}:{}),
          ...(creator.avatar_url?{"image":creator.avatar_url}:{})
        }
      }
    };
  }

  const discoveryMatch=basePath.match(/^\/discover\/([a-z0-9-]+)$/);
  if(discoveryMatch && !["explore","studio","creators","rights","about","featured","trending"].includes(discoveryMatch[1])) {
    const item=await db.prepare(`SELECT d.id,d.slug,d.item_type,d.title,d.tagline,d.short_description,
      d.description_markdown,d.primary_url,d.pricing_model,d.price_amount_minor,d.price_currency,
      d.language_code,d.country_code,d.details_json,d.seo_title,d.seo_description,d.published_at,
      cp.public_name AS creator_name,cp.handle AS creator_handle,cp.account_kind AS creator_kind,
      (SELECT asset_url FROM discovery_media m WHERE m.owner_type='discovery' AND m.owner_id=d.id
        AND m.media_role IN ('cover','logo') AND m.moderation_status='approved'
        ORDER BY CASE m.media_role WHEN 'cover' THEN 0 ELSE 1 END,m.position LIMIT 1) AS cover_url
      FROM discoveries d JOIN creator_profiles cp ON cp.id=d.creator_id
      WHERE d.slug=? AND d.status='published' AND d.visibility='public' AND cp.visibility='public' LIMIT 1`)
      .bind(discoveryMatch[1]).first();
    if(!item)return {notFound:true};
    const title=(item.seo_title||item.title)+" | Nexauren Discover";
    const description=(item.seo_description||item.short_description||item.tagline).slice(0,250);
    const [categories,links,gallery,ratingSummary,ratingRows,reviewRows]=await Promise.all([
      db.prepare("SELECT c.slug,c.name_en,c.name_pt FROM discovery_categories dc JOIN discover_categories c ON c.id=dc.category_id WHERE dc.discovery_id=? AND c.is_active=1 ORDER BY dc.is_primary DESC,c.sort_order").bind(item.id).all(),
      db.prepare("SELECT link_type,label,url FROM discovery_links WHERE discovery_id=? ORDER BY position").bind(item.id).all(),
      db.prepare("SELECT asset_url,alt_text,position FROM discovery_media WHERE owner_type='discovery' AND owner_id=? AND media_role='gallery' AND moderation_status='approved' ORDER BY position").bind(item.id).all(),
      db.prepare("SELECT COUNT(*) AS total,ROUND(AVG(rating),1) AS average FROM discovery_reviews WHERE discovery_id=? AND status='published'").bind(item.id).first(),
      db.prepare("SELECT rating,COUNT(*) AS total FROM discovery_reviews WHERE discovery_id=? AND status='published' GROUP BY rating").bind(item.id).all(),
      db.prepare("SELECT r.rating,r.review_text,r.created_at,COALESCE(cp.public_name,'Nex Creator') AS reviewer_name FROM discovery_reviews r JOIN discover_users u ON u.id=r.user_id LEFT JOIN creator_profiles cp ON cp.user_id=u.id AND cp.visibility='public' WHERE r.discovery_id=? AND r.status='published' AND r.review_text<>'' ORDER BY r.created_at DESC LIMIT 6").bind(item.id).all()
    ]);
    const details=discoverParseJson(item.details_json,{});
    const categoryNames=(categories.results||[]).map(c=>'<a class="discover-detail-category" href="'+(lang==="pt"?"/pt":"")+'/discover/categories/'+escape(c.slug)+'/">'+escape(lang==="pt"?c.name_pt:c.name_en)+'</a>').join("");
    const detailHtml=discoverDetailRows(details,lang);
    const descriptionHtml=discoverTextHtml(item.description_markdown);
    const actionLabel=escape(details.primary_action_label||(lang==="pt"?"Abrir link":"Open link"));
    const galleryHtml=(gallery.results||[]).map(image=>'<figure class="discover-store-shot"><img loading="lazy" src="'+escape(image.asset_url)+'" alt="'+escape(image.alt_text||item.title)+'"></figure>').join("");
    const linkHtml=(links.results||[]).map(link=>'<a class="discover-button discover-button-secondary" href="'+escape(link.url)+'" target="_blank" rel="noopener noreferrer">'+escape(link.label)+' ↗</a>').join("");
    const ratingTotal=Number(ratingSummary?.total||0);
    const ratingAverage=ratingSummary?.average==null?null:Number(ratingSummary.average);
    const ratingDistribution=[5,4,3,2,1].map(rating=>({rating,count:(ratingRows.results||[]).find(row=>Number(row.rating)===rating)?.total||0}));
    const ratingBars=ratingDistribution.map(row=>{
      const count=Number(row.count||0);
      const percent=ratingTotal?Math.round(count/ratingTotal*100):0;
      return '<div class="discover-rating-row"><span>'+row.rating+'</span><div class="discover-rating-track"><i style="width:'+percent+'%"></i></div><small>'+count+'</small></div>';
    }).join("");
    const reviewCards=(reviewRows.results||[]).map(review=>{
      const date=escape(String(review.created_at||"").slice(0,10));
      const stars="★".repeat(Number(review.rating))+"☆".repeat(5-Number(review.rating));
      return '<article class="discover-review-card"><div class="discover-review-head"><strong>'+escape(review.reviewer_name)+'</strong><time>'+date+'</time></div><div class="discover-review-stars">'+stars+'</div><p>'+escape(review.review_text)+'</p></article>';
    }).join("");
    const ratingsHtml='<section class="discover-store-section discover-ratings-section"><div class="discover-section-head"><div><h2>'+(lang==="pt"?"Classificações e críticas":"Ratings and reviews")+'</h2><p>'+(lang==="pt"?"Opiniões de pessoas que conheceram esta descoberta":"Feedback from people who explored this discovery")+'</p></div></div><div class="discover-rating-overview"><div class="discover-rating-score"><strong>'+(ratingAverage==null?"—":ratingAverage.toFixed(1).replace(".",lang==="pt"?",":"."))+'</strong><span>'+(ratingAverage==null?(lang==="pt"?"Sem classificações":"No ratings yet"):"★".repeat(Math.round(ratingAverage)))+'</span><small>'+ratingTotal+' '+(lang==="pt"?"classificações":"ratings")+'</small></div><div class="discover-rating-bars">'+ratingBars+'</div></div><div class="discover-review-list">'+(reviewCards||'<div class="discover-review-empty">'+(lang==="pt"?"Ainda não há críticas escritas. Sê a primeira pessoa a partilhar uma opinião útil.":"No written reviews yet. Be the first to share useful feedback.")+'</div>')+'</div><a class="discover-text-link" href="'+(lang==="pt"?"/pt":"")+'/discover/studio/">'+(lang==="pt"?"Inicia sessão para classificar esta descoberta":"Sign in to rate this discovery")+' →</a></section>';
    const coverHtml=item.cover_url?'<div class="discover-store-icon"><img src="'+escape(item.cover_url)+'" alt="'+escape(item.title)+'"></div>':'<div class="discover-store-icon discover-store-icon-placeholder">'+escape((item.title||"N").slice(0,1).toUpperCase())+'</div>';
    const priceLabel=item.pricing_model==="free"?(lang==="pt"?"Gratuito":"Free"):item.pricing_model==="freemium"?(lang==="pt"?"Gratuito · compras opcionais":"Free · optional purchases"):item.pricing_model==="not_applicable"?"":item.pricing_model.replaceAll("_"," ");
    const primaryButton=item.primary_url?'<a class="discover-store-primary" href="'+escape(item.primary_url)+'" target="_blank" rel="noopener noreferrer">'+actionLabel+' <span>↗</span></a>':"";
    const initialHtml='<article class="discover-store-page"><header class="discover-store-hero">'+coverHtml+'<div class="discover-store-heading"><div class="discover-card-meta"><span class="discover-chip">'+escape(item.item_type.replaceAll("_"," "))+'</span><span>'+categoryNames+'</div><h1 class="discover-detail-title">'+escape(item.title)+'</h1><p class="discover-store-tagline">'+escape(item.tagline)+'</p><p class="discover-store-creator">'+(lang==="pt"?"Criado por":"Created by")+' <a class="discover-text-link" href="'+(lang==="pt"?"/pt":"")+'/discover/creators/'+escape(item.creator_handle)+'/">'+escape(item.creator_name)+'</a></p><div class="discover-store-meta">'+(priceLabel?'<span>'+escape(priceLabel)+'</span>':"")+(item.language_code?'<span>'+escape(item.language_code.toUpperCase())+'</span>':"")+'</div></div></header><div class="discover-store-actions">'+primaryButton+linkHtml+'</div>'+(galleryHtml?'<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+(lang==="pt"?"Capturas de ecrã e galeria":"Screenshots and gallery")+'</h2><p>'+(lang==="pt"?"Imagens desta criação":"Images from this creation")+'</p></div></div><div class="discover-store-gallery">'+galleryHtml+'</div></section>':"")+'<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+(lang==="pt"?"Acerca desta criação":"About this creation")+'</h2></div></div><p class="discover-store-short-description">'+escape(item.short_description)+'</p><div class="discover-store-description">'+descriptionHtml+'</div></section>'+(detailHtml?'<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+(lang==="pt"?"Informações e características":"Information and features")+'</h2></div></div><dl class="discover-store-details">'+detailHtml+'</dl></section>':"")+ratingsHtml+'<section class="discover-store-report"><button class="discover-button discover-button-quiet" id="report-discovery" type="button">'+(lang==="pt"?"Denunciar esta descoberta":"Report this discovery")+'</button><form id="discovery-report-form" hidden><div class="discover-field"><label>'+(lang==="pt"?"Motivo":"Reason")+'</label><select name="reason"><option value="spam">Spam</option><option value="misleading">'+(lang==="pt"?"Enganoso":"Misleading")+'</option><option value="impersonation">'+(lang==="pt"?"Falsidade de identidade":"Impersonation")+'</option><option value="harmful">'+(lang==="pt"?"Conteúdo prejudicial":"Harmful content")+'</option><option value="copyright">'+(lang==="pt"?"Direitos de autor":"Copyright")+'</option><option value="broken_link">'+(lang==="pt"?"Link quebrado":"Broken link")+'</option><option value="privacy">'+(lang==="pt"?"Privacidade":"Privacy")+'</option><option value="other">'+(lang==="pt"?"Outro":"Other")+'</option></select></div><div class="discover-field"><label>'+(lang==="pt"?"Detalhes (opcional)":"Details (optional)")+'</label><textarea name="details" maxlength="1200"></textarea></div><div id="report-message"></div><button class="discover-button discover-button-small" type="submit">'+(lang==="pt"?"Enviar denúncia":"Send report")+'</button></form></section></article>';
    const pageUrl=lang==="pt"?alternates.pt+"/"+item.slug+"/":alternates.en+"/"+item.slug+"/";
    const schemaTypes={software:"SoftwareApplication",physical_product:"Product",digital_product:"Product",book_writing:"Book",music_audio:"MusicRecording",video_film:"VideoObject",game:"VideoGame",art_design:"VisualArtwork",website:"WebSite"};
    const schemaType=schemaTypes[item.item_type]||"CreativeWork";
    const price=Number(item.price_amount_minor||0)/100;
    return {
      title,description,image:item.cover_url||"https://nexaurenstory.com/discover-social.svg",
      imageAlt:item.cover_url
        ? (lang==="pt"?"Capa de "+item.title:"Cover for "+item.title)
        : "Nexauren Discover project preview",
      canonical:pageUrl,
      alternateEn:alternates.en+"/"+item.slug+"/",
      alternatePt:alternates.pt+"/"+item.slug+"/",
      indexable:indexingEnabled,initialHtml,
      jsonLd:{
        "@context":"https://schema.org","@type":schemaType,"name":item.title,
        "description":description,"url":pageUrl,
        ...(item.cover_url?{"image":item.cover_url}:{}),
        "creator":{"@type":item.creator_kind==="person"?"Person":"Organization","name":item.creator_name},
        ...(item.primary_url?{"sameAs":item.primary_url}:{}),
        ...(item.country_code?{"countryOfOrigin":item.country_code}:{})
      }
    };
  }
  return {};
}
async function discoverSitemapResponse(env,request) {
  const db=env.DISCOVER_DB;
  if(!db)return new Response("Not found",{status:404});
  try {
    const settings=await discoverSeoConfig(db);
    if(settings.public_indexing_enabled!==true)return new Response("Not found",{status:404});

    const base="https://nexaurenstory.com";
    const urlsPerFile=10000;
    const recordsPerFile=urlsPerFile/2;
    const path=new URL(request.url).pathname;
    const categoryShard=path.match(/^\/discover\/sitemaps\/category\/([a-z0-9-]+)-([1-9][0-9]*)\.xml$/);
    const creatorShard=path.match(/^\/discover\/sitemaps\/creators-([1-9][0-9]*)\.xml$/);
    const coreShard=path==="/discover/sitemaps/core.xml";
    const xmlResponse=(xml)=>new Response(request.method==="HEAD"?null:xml,{
      status:200,headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=5","x-content-type-options":"nosniff"}
    });
    const urlset=(entries)=>`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`;
    const sitemapEntry=(loc)=>"<sitemap><loc>"+discoverEscapeXml(loc)+"</loc></sitemap>";
    const urlEntry=(loc,lastmod)=>`<url><loc>${discoverEscapeXml(loc)}</loc>${lastmod?`<lastmod>${discoverEscapeXml(String(lastmod).slice(0,10))}</lastmod>`:""}</url>`;

    if(path==="/discover/sitemap.xml") {
      const [categories,creatorCount]=await Promise.all([
        db.prepare(`SELECT c.slug,COUNT(DISTINCT d.id) AS total
          FROM discover_categories c JOIN discovery_categories dc ON dc.category_id=c.id
          JOIN discoveries d ON d.id=dc.discovery_id JOIN creator_profiles cp ON cp.id=d.creator_id
          WHERE c.is_active=1 AND d.status='published' AND d.visibility='public' AND cp.visibility='public'
          GROUP BY c.id ORDER BY c.sort_order,c.name_en`).all(),
        db.prepare(`SELECT COUNT(*) AS total FROM creator_profiles cp WHERE cp.visibility='public'
          AND EXISTS(SELECT 1 FROM discoveries d WHERE d.creator_id=cp.id AND d.status='published' AND d.visibility='public')`).first()
      ]);
      const entries=[sitemapEntry(base+"/discover/sitemaps/core.xml")];
      const creatorPages=Math.ceil(Number(creatorCount?.total||0)/recordsPerFile);
      for(let page=1;page<=creatorPages;page++)entries.push(sitemapEntry(base+`/discover/sitemaps/creators-${page}.xml`));
      for(const category of categories.results||[]) {
        const pages=Math.ceil(Number(category.total||0)/recordsPerFile);
        for(let page=1;page<=pages;page++)entries.push(sitemapEntry(base+`/discover/sitemaps/category/${category.slug}-${page}.xml`));
      }
      return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</sitemapindex>`);
    }

    if(coreShard) {
      const categories=await db.prepare("SELECT slug FROM discover_categories WHERE is_active=1 ORDER BY sort_order,name_en").all();
      const entries=[urlEntry(base+"/discover/"),urlEntry(base+"/pt/discover/"),
        urlEntry(base+"/discover/creators/"),urlEntry(base+"/pt/discover/creators/")];
      for(const category of categories.results||[]) {
        entries.push(urlEntry(base+`/discover/categories/${category.slug}/`));
        entries.push(urlEntry(base+`/pt/discover/categories/${category.slug}/`));
      }
      return xmlResponse(urlset(entries));
    }

    if(creatorShard) {
      const page=Number(creatorShard[1]);
      const creators=await db.prepare(`SELECT cp.handle,cp.updated_at FROM creator_profiles cp
        WHERE cp.visibility='public' AND EXISTS(SELECT 1 FROM discoveries d WHERE d.creator_id=cp.id AND d.status='published' AND d.visibility='public')
        ORDER BY cp.updated_at DESC LIMIT ? OFFSET ?`).bind(recordsPerFile,(page-1)*recordsPerFile).all();
      const entries=[];
      for(const creator of creators.results||[]) {
        entries.push(urlEntry(base+`/discover/creators/${creator.handle}/`,creator.updated_at));
        entries.push(urlEntry(base+`/pt/discover/creators/${creator.handle}/`,creator.updated_at));
      }
      return xmlResponse(urlset(entries));
    }

    if(categoryShard) {
      const slug=categoryShard[1],page=Number(categoryShard[2]);
      const category=await db.prepare("SELECT id FROM discover_categories WHERE slug=? AND is_active=1 LIMIT 1").bind(slug).first();
      if(!category)return new Response("Not found",{status:404});
      const items=await db.prepare(`SELECT d.slug,d.published_at FROM discoveries d
        JOIN discovery_categories dc ON dc.discovery_id=d.id JOIN creator_profiles cp ON cp.id=d.creator_id
        WHERE dc.category_id=? AND d.status='published' AND d.visibility='public' AND cp.visibility='public'
        ORDER BY d.published_at DESC LIMIT ? OFFSET ?`).bind(category.id,recordsPerFile,(page-1)*recordsPerFile).all();
      const entries=[];
      for(const item of items.results||[]) {
        entries.push(urlEntry(base+`/discover/${item.slug}/`,item.published_at));
        entries.push(urlEntry(base+`/pt/discover/${item.slug}/`,item.published_at));
      }
      return xmlResponse(urlset(entries));
    }

    return new Response("Not found",{status:404});
  } catch {
    return new Response("Sitemap unavailable",{status:503,headers:{"cache-control":"no-store"}});
  }
}
function discoverHtmlResponse(html,request,indexable=false,status=200){
  const base=htmlResponse(html,request);
  const headers=new Headers(base.headers);
  if(indexable)headers.delete("x-robots-tag");
  else headers.set("x-robots-tag","noindex, nofollow, noarchive");
  headers.set("cache-control","no-store");
  return new Response(base.body,{status,statusText:base.statusText,headers});
}

function unavailablePage(request){
  const pt=new URL(request.url).pathname.startsWith("/pt/");
  const message=pt?"Não foi possível carregar esta página neste momento.":"This page could not be loaded right now.";
  const html='<!doctype html><html lang="'+(pt?"pt-PT":"en")+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#176DE5"><title>Nexauren — temporarily unavailable</title><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>'+message+'</h1><a class="primary-button" href="'+(pt?"/pt/":"/")+'">'+(pt?"Voltar ao início":"Return home")+'</a></main></body></html>';
  return htmlResponse(html,request,503);
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);

    // Firebase Authentication helper endpoints are proxied on the site's own
    // origin so redirect sign-in does not depend on third-party storage.
    if(url.pathname.startsWith("/__/auth/")||url.pathname.startsWith("/__/firebase/")){
      const upstreamUrl=new URL(url.pathname+url.search,"https://"+FIREBASE_PROJECT+".firebaseapp.com");
      const upstreamRequest=new Request(upstreamUrl,request);
      const upstreamResponse=await fetch(upstreamRequest,{redirect:"manual"});
      const headers=new Headers(upstreamResponse.headers);
      const location=headers.get("location");
      if(location){
        const redirectUrl=new URL(location,upstreamUrl);
        if(redirectUrl.origin==="https://"+FIREBASE_PROJECT+".firebaseapp.com"&&
          (redirectUrl.pathname.startsWith("/__/auth/")||redirectUrl.pathname.startsWith("/__/firebase/"))){
          redirectUrl.protocol="https:";
          redirectUrl.host=url.host;
          headers.set("location",redirectUrl.toString());
        }
      }
      headers.set("cache-control","no-store");
      headers.set("x-content-type-options","nosniff");
      return new Response(upstreamResponse.body,{
        status:upstreamResponse.status,
        statusText:upstreamResponse.statusText,
        headers
      });
    }
    if(request.method==="OPTIONS") {
      const origin=request.headers.get("origin");
      if(origin&&origin!==url.origin)return json({error:"origin_not_allowed"},403);
      return new Response(null,{status:204,headers:{
        "access-control-allow-origin":url.origin,
        "access-control-allow-methods":url.pathname.startsWith("/api/v1/discover/")?"GET, HEAD, POST, PATCH, DELETE, OPTIONS":"GET, HEAD, OPTIONS",
        "access-control-allow-headers":url.pathname.startsWith("/api/v1/discover/")?"authorization, content-type":"content-type",
        "access-control-max-age":"600",
        "vary":"Origin"
      }});
    }

    if(url.pathname.startsWith("/api/")) {
      const origin=request.headers.get("origin");
      if(origin&&origin!==url.origin)return json({error:"origin_not_allowed"},403);
      if(url.pathname.startsWith("/api/v1/discover/"))return addSecurityHeaders(await handleDiscoverApi(request,env),request);
      if(request.method!=="GET"&&request.method!=="HEAD")return json({error:"method_not_allowed"},405,{"allow":"GET, HEAD, OPTIONS"});
      if(url.pathname==="/api/v1/health")return json({
        ok:true,
        service:"nexauren-story",
        runtime:"cloudflare-worker",
        version:VERSION,
        stack:["HTML","CSS","JavaScript","Firebase"],
        pageRendering:"on-demand"
      });
      if(url.pathname==="/api/v1/store/apps")return getPublishedApps();
      if(url.pathname==="/api/v1/tools/catalog") {
        const assetUrl=new URL("/data/activeTools.json",url.origin);
        const response=await env.ASSETS.fetch(new Request(assetUrl,{method:request.method,headers:request.headers}));
        return addSecurityHeaders(response,request);
      }
      return json({error:"api_route_not_found"},404);
    }

    if(request.method!=="GET"&&request.method!=="HEAD")return addSecurityHeaders(await env.ASSETS.fetch(request),request);

    const normalized=normalizePath(url.pathname);
    if(normalized==="/pt")return Response.redirect(new URL("/pt/"+url.search,url.origin),301);

    if(normalized==="/robots.txt"){
      const robotsAsset=await env.ASSETS.fetch(new Request(new URL("/robots.txt",url.origin)));
      if(!robotsAsset.ok)return addSecurityHeaders(robotsAsset,request);
      let robotsText=await robotsAsset.text();
      const indexing=env.DISCOVER_DB?await discoverSeoConfig(env.DISCOVER_DB):{public_indexing_enabled:false};
      if(indexing.public_indexing_enabled===true&&!robotsText.includes("/discover/sitemap.xml")){
        robotsText=robotsText.trimEnd()+"\nSitemap: https://nexaurenstory.com/discover/sitemap.xml\n";
      }
      return addSecurityHeaders(new Response(request.method==="HEAD"?null:robotsText,{status:robotsAsset.status,headers:{
        "content-type":"text/plain; charset=utf-8",
        "cache-control":"public, max-age=300"
      }}),request);
    }

    // Discover's browser assets live under /discover/, alongside dynamic page routes.
    // Serve these files from the static asset binding before the page router can match them.
    if(normalized==="/discover/discover.css"||normalized==="/discover/discover.js"||normalized==="/discover/hero-creator.webp"){
      return addSecurityHeaders(await env.ASSETS.fetch(request),request);
    }

    // Native Admin Google sign-in is a private hand-off page. Serve it as a
    // static asset instead of letting the dynamic Discover page router catch it.
    if(normalized==="/discover/native-login.js"){
      return addSecurityHeaders(await env.ASSETS.fetch(request),request);
    }
    if(normalized==="/discover/native-login"||normalized==="/discover/native-login/"){
      const loginAsset=new URL("/discover/native-login.html",url.origin);
      const loginResponse=await env.ASSETS.fetch(new Request(loginAsset,{method:request.method,headers:request.headers}));
      const loginHeaders=new Headers(loginResponse.headers);
      loginHeaders.set("cache-control","no-store");
      loginHeaders.set("x-robots-tag","noindex, nofollow, noarchive");
      return addSecurityHeaders(new Response(loginResponse.body,{status:loginResponse.status,statusText:loginResponse.statusText,headers:loginHeaders}),request);
    }

    if(normalized==="/discover/sitemap.xml"||normalized.startsWith("/discover/sitemaps/")){
      return await discoverSitemapResponse(env,request);
    }
    if(normalized==="/discover"||normalized.startsWith("/discover/")||normalized==="/pt/discover"||normalized.startsWith("/pt/discover/")){
      let metadata={};
      try { metadata=await discoverPageMetadata(env,normalized); } catch { metadata={}; }
      if(metadata.notFound){
        const language=normalized.startsWith("/pt/")?"pt":"en";
        const title=language==="pt"?"Conteúdo não encontrado | Nexauren Discover":"Content not found | Nexauren Discover";
        const description=language==="pt"?"Esta descoberta ou perfil não está disponível.":"This discovery or creator profile is not available.";
        const initialHtml=`<section class="discover-empty"><strong>${title}</strong>${description}</section>`;
        return discoverHtmlResponse(renderDiscoverPage(normalized,{title,description,initialHtml}),request,false,404);
      }
      return discoverHtmlResponse(renderDiscoverPage(normalized,metadata),request,metadata.indexable===true);
    }

    if(normalized==="/r"||normalized.startsWith("/r/")){
      const resolverUrl=new URL("/r/index.html",url.origin);
      const resolverRequest=new Request(resolverUrl,{method:request.method,headers:request.headers});
      return addSecurityHeaders(await env.ASSETS.fetch(resolverRequest),request);
    }

    if(routeForWorker(normalized)){
      try{
        const {active,translations}=await loadSiteData(env,url.origin);
        const lang=normalized==="/pt"||normalized.startsWith("/pt/")?"pt":"en";
        const page=renderSitePage(normalized,lang,active,translations);
        if(page)return htmlResponse(page,request);
      }catch(error){
        return unavailablePage(request);
      }
    }

    return addSecurityHeaders(await env.ASSETS.fetch(request),request);
  }
};
