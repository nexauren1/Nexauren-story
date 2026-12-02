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

function discoverHtmlResponse(html,request){
  const base=htmlResponse(html,request);
  const headers=new Headers(base.headers);
  headers.set("x-robots-tag","noindex, nofollow, noarchive");
  headers.set("cache-control","no-store");
  return new Response(base.body,{status:base.status,statusText:base.statusText,headers});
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
        "access-control-allow-methods":url.pathname.startsWith("/api/v1/discover/")?"GET, HEAD, POST, PATCH, OPTIONS":"GET, HEAD, OPTIONS",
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

    if(normalized==="/discover"||normalized.startsWith("/discover/")||normalized==="/pt/discover"||normalized.startsWith("/pt/discover/")){
      return discoverHtmlResponse(renderDiscoverPage(normalized),request);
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
