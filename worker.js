import { renderSitePage } from "./worker/pages.js";

const FIREBASE_PROJECT = "nexauren-story-e8327";
const VERSION = "3.1.0";
// Every active tool is rendered by the new universal Worker page renderer.
const STATIC_TOOL_PAGES = new Set(["dynamic-qr-code-generator-free"]);
const INFORMATION_PAGES = new Set(["about","contact","privacy","terms","cookies","faq","story","legal-notice"]);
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

async function loadSiteData(env,origin){
  if(!siteDataCache){
    const paths=["/data/activeTools.json","/translations/en.json","/translations/es.json","/translations/fr.json","/translations/de.json"];
    siteDataCache=Promise.all(paths.map(path=>env.ASSETS.fetch(new Request(new URL(path,origin)))))
      .then(async responses=>{
        if(responses.some(response=>!response.ok))throw new Error("Catalogue or language resources could not be loaded.");
        const [active,en,es,fr,de]=await Promise.all(responses.map(response=>response.json()));
        return {active,translations:{en,es,fr,de}};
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
  if(/^\/(?:pt|es|fr|de)?\/?account(?:\/|$)/.test(path)||path.startsWith("/api/")||path.startsWith("/r/")) {
    headers.set("cache-control","no-store");
  } else if(response.headers.get("content-type")?.includes("text/html")) {
    headers.set("cache-control","public, max-age=60, stale-while-revalidate=300");
  }
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

function routeForWorker(pathname){
  const normalized=normalizePath(pathname);
  const match=normalized.match(/^\/(pt|es|fr|de)(?=\/|$)/);
  const local=match?normalized.slice(match[0].length)||"/":normalized;
  const language=match?.[1]||"en";
  const informationSlug=local.startsWith("/")?local.slice(1):local;
  if((language==="es"||language==="fr"||language==="de")&&local==="/")return true;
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

function unavailablePage(request){
  const pt=new URL(request.url).pathname.startsWith("/pt/");
  const message=pt?"Não foi possível carregar esta página neste momento.":"This page could not be loaded right now.";
  const html='<!doctype html><html lang="'+(pt?"pt-PT":"en")+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#176DE5"><title>Nexauren — temporarily unavailable</title><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>'+message+'</h1><a class="primary-button" href="'+(pt?"/pt/":"/")+'">'+(pt?"Voltar ao início":"Return home")+'</a></main></body></html>';
  return htmlResponse(html,request,503);
}

function retiredSectionResponse(request){
  const pt=new URL(request.url).pathname.startsWith("/pt/");
  const title=pt?"Secção desativada":"Section retired";
  const message=pt?"Esta área deixou de fazer parte do site. Explora as ferramentas online da Nexauren.":"This section is no longer part of the website. Explore Nexauren's online tools.";
  const href=pt?"/pt/tools/":"/tools/",label=pt?"Explorar ferramentas":"Explore online tools";
  const html='<!doctype html><html lang="'+(pt?"pt-PT":"en")+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#060A1C"><title>'+title+' | Nexauren</title><link rel="stylesheet" href="/site-static.css"><link rel="stylesheet" href="/site-enhancements.css"><link rel="icon" href="/nexauren-symbol.svg" type="image/svg+xml"></head><body><main class="not-found"><img src="/nexauren-symbol.svg" alt="Nexauren"><h1>'+title+'</h1><p>'+message+'</p><a class="primary-button" href="'+href+'">'+label+' ↗</a></main></body></html>';
  const response=htmlResponse(html,request,410),headers=new Headers(response.headers);
  headers.set("x-robots-tag","noindex, nofollow, noarchive");headers.set("cache-control","no-store");
  return new Response(response.body,{status:410,statusText:response.statusText,headers});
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
    // The apex domain belongs to the Nexauren Central Hub. This Worker only serves tools.nexaurenstory.com.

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
      if(request.method!=="GET"&&request.method!=="HEAD")return json({error:"method_not_allowed"},405,{"allow":"GET, HEAD, OPTIONS"});
      if(url.pathname==="/api/v1/health")return json({
        ok:true,
        service:"nexauren-story",
        runtime:"cloudflare-worker",
        version:VERSION,
        stack:["HTML","CSS","JavaScript","Firebase"],
        pageRendering:"on-demand"
      });
      if(url.pathname==="/api/v1/tools/catalog") {
        const assetUrl=new URL("/data/activeTools.json",url.origin);
        const response=await env.ASSETS.fetch(new Request(assetUrl,{method:request.method,headers:request.headers}));
        return addSecurityHeaders(response,request);
      }
      return json({error:"api_route_not_found"},404);
    }

    if(request.method!=="GET"&&request.method!=="HEAD")return addSecurityHeaders(await env.ASSETS.fetch(request),request);

    const normalized=normalizePath(url.pathname);
    const localeRoot=normalized.match(/^\/(es|fr|de)$/);
    if(localeRoot)return addSecurityHeaders(Response.redirect(new URL(localeRoot[0]+"/tools/"+url.search,url.origin),301),request);
    const staticLandingRoutes=new Set(["/tools/dynamic-qr-code-generator-free","/pt/tools/dynamic-qr-code-generator-free"]);
    if(staticLandingRoutes.has(normalized)&&!url.pathname.endsWith("/"))return addSecurityHeaders(Response.redirect(new URL(normalized+"/"+url.search,url.origin),301),request);
    if(normalized==="/pt")return Response.redirect(new URL("/pt/"+url.search,url.origin),301);

    if(normalized==="/robots.txt"){
      const robotsAsset=await env.ASSETS.fetch(new Request(new URL("/robots.txt",url.origin)));
      if(!robotsAsset.ok)return addSecurityHeaders(robotsAsset,request);
      const robotsText=await robotsAsset.text();
      return addSecurityHeaders(new Response(request.method==="HEAD"?null:robotsText,{status:robotsAsset.status,headers:{
        "content-type":"text/plain; charset=utf-8",
        "cache-control":"public, max-age=300"
      }}),request);
    }

    // Retire the old Discover product and Android app catalogue.
    if(normalized==="/discover"||normalized.startsWith("/discover/")||normalized==="/pt/discover"||normalized.startsWith("/pt/discover/"))return retiredSectionResponse(request);
    const routeLocale=normalized.match(/^\/(pt|es|fr|de)(?=\/|$)/)?.[1]||"en";
    const routePrefix=routeLocale==="en"?"":"/"+routeLocale;
    const localRoute=routePrefix&&normalized.startsWith(routePrefix+"/")?normalized.slice(routePrefix.length):normalized;
    if(localRoute==="/apps"||localRoute.startsWith("/apps/"))return addSecurityHeaders(Response.redirect(new URL(routePrefix+"/tools/"+url.search,url.origin),301),request);
    if(localRoute==="/app-development"||localRoute.startsWith("/app-development/"))return addSecurityHeaders(Response.redirect(new URL(routePrefix+"/contact/"+url.search,url.origin),301),request);

    if(normalized==="/r"||normalized.startsWith("/r/")){
      const resolverUrl=new URL("/r/index.html",url.origin);
      const resolverRequest=new Request(resolverUrl,{method:request.method,headers:request.headers});
      return addSecurityHeaders(await env.ASSETS.fetch(resolverRequest),request);
    }

    // All generated HTML pages use a trailing-slash canonical URL.
    // Keep API, resolver, static assets and the preserved QR landing pages untouched.
    if(!url.pathname.endsWith("/")&&!/\.[^/]+$/.test(url.pathname)&&routeForWorker(normalized)){
      return addSecurityHeaders(
        Response.redirect(new URL(normalized+"/"+url.search,url.origin),301),
        request
      );
    }

    if(routeForWorker(normalized)){
      try{
        const {active,translations}=await loadSiteData(env,url.origin);
        const languageMatch=normalized.match(/^\/(pt|es|fr|de)(?=\/|$)/);
        const lang=languageMatch?.[1]||"en";
        const page=renderSitePage(normalized,lang,active,translations);
        if(page)return htmlResponse(page,request);
      }catch(error){
        return unavailablePage(request);
      }
    }

    return addSecurityHeaders(await env.ASSETS.fetch(request),request);
  }
};
