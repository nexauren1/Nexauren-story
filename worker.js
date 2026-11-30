const FIREBASE_PROJECT = "nexauren-story-e8327";
const FIREBASE_API_KEY = "AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw";
const VERSION = "2.1.0";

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
      where:{
        fieldFilter:{
          field:{fieldPath:"status"},
          op:"EQUAL",
          value:{stringValue:"published"}
        }
      }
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

function addSecurityHeaders(response,request) {
  const headers=new Headers(response.headers);
  headers.set("x-content-type-options","nosniff");
  headers.set("referrer-policy","strict-origin-when-cross-origin");
  headers.set("x-frame-options","SAMEORIGIN");
  headers.set("permissions-policy","camera=(self), microphone=(self), clipboard-read=(self), clipboard-write=(self)");
  const path=new URL(request.url).pathname;
  if(path.startsWith("/account")||path.startsWith("/api/")||path.startsWith("/r/")) {
    headers.set("cache-control","no-store");
  } else if(response.headers.get("content-type")?.includes("text/html")) {
    headers.set("cache-control","public, max-age=60, stale-while-revalidate=300");
  }
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(request.method==="OPTIONS") {
      const origin=request.headers.get("origin");
      if(origin&&origin!==url.origin)return json({error:"origin_not_allowed"},403);
      return new Response(null,{status:204,headers:{
        "access-control-allow-origin":url.origin,
        "access-control-allow-methods":"GET, HEAD, OPTIONS",
        "access-control-allow-headers":"content-type",
        "access-control-max-age":"600",
        "vary":"Origin"
      }});
    }

    if(url.pathname.startsWith("/api/")) {
      const origin=request.headers.get("origin");
      if(origin&&origin!==url.origin)return json({error:"origin_not_allowed"},403);
      if(request.method!=="GET")return json({error:"method_not_allowed"},405,{"allow":"GET, OPTIONS"});
      if(url.pathname==="/api/v1/health")return json({
        ok:true,
        service:"nexauren-story",
        runtime:"cloudflare-worker",
        version:VERSION,
        stack:["HTML","CSS","JavaScript","Firebase"]
      });
      if(url.pathname==="/api/v1/store/apps")return getPublishedApps();
      if(url.pathname==="/api/v1/tools/catalog") {
        const assetUrl=new URL("/data/activeTools.json",url.origin);
        const response=await env.ASSETS.fetch(new Request(assetUrl,{method:request.method,headers:request.headers}));
        return addSecurityHeaders(response,request);
      }
      return json({error:"api_route_not_found"},404);
    }

    const assetResponse=await env.ASSETS.fetch(request);
    return addSecurityHeaders(assetResponse,request);
  }
};