import { Pool } from "pg";
import { ROOMS } from "@/data/rooms";
import type { Queryable } from "@/lib/standalone-booking-core";
export const categories = ROOMS.map(r=>({id:r.slug,name:r.name,rate:r.basePrice}));
export const enabled=()=>process.env.AMBARISH_STANDALONE_BOOKING==="true";
let pool:Pool|undefined;
export async function transaction<T>(work:(c:Queryable)=>Promise<T>):Promise<T>{
  const url=process.env.AMBARISH_BOOKING_DATABASE_URL;
  if(!url) throw new Error("Standalone booking database not configured");
  if (!pool) {
    pool=new Pool({
      connectionString:url,
      max:3,
      connectionTimeoutMillis:10000,
      idleTimeoutMillis:5000,
      statement_timeout:8000,
      keepAlive:true,
    });
    pool.on("error",()=>console.error("[Ambarish standalone] An idle booking database connection failed"));
  }
  const client=await pool.connect();
  let broken: Error | undefined;
  const onClientError = (err: Error) => {
    broken = err;
    console.error("[Ambarish standalone] Active booking database connection error:", err.message);
  };
  client.on("error", onClientError);
  try{
    await client.query("BEGIN");
    const result=await work(client);
    await client.query("COMMIT");
    return result;
  } catch(e) {
    broken = e instanceof Error ? e : new Error(String(e));
    try{await client.query("ROLLBACK");}catch{}
    throw e;
  } finally {
    client.off("error", onClientError);
    client.release(broken);
  }
}
export function h(v:unknown){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));}
type HtmlResponseOptions = { headers?: Record<string,string>; allowLocalImages?: boolean };
export function htmlResponse(title:string,css:string,body:string,status=200,{ headers, allowLocalImages }:HtmlResponseOptions={}){
  const imagePolicy = allowLocalImages ? " img-src 'self';" : "";
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${h(title)} | Ambarish</title><style>${css}</style></head><body>${body}</body></html>`,{
    status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":`default-src 'none';${imagePolicy} style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,...headers}
  });
}
export function page(title:string,body:string,status=200,extra:Record<string,string>={}){
  return htmlResponse(title,
    "body{font:16px system-ui;background:#f8f6f2;color:#24201b;margin:0}main{max-width:70rem;margin:auto;padding:24px}small{color:#655748}h1,h2{font-family:Georgia,serif}form,.panel{padding:18px;background:white;border:1px solid #ddd4c7;border-radius:10px;margin:12px 0}label{display:block;margin:8px 0}input,select,button{font:inherit;padding:.45em;max-width:100%;box-sizing:border-box}button{background:#383024;color:white;border:0;border-radius:6px;padding:.55em .85em;cursor:pointer}a{color:#68501b}.row{display:flex;gap:12px;flex-wrap:wrap;align-items:end}.record{overflow-wrap:anywhere}.notice{background:#fff1ce;padding:10px;border-radius:6px}summary{cursor:pointer}",
    `<main><small>HOTEL AMBARISH GRAND RESIDENCY</small><h1>${h(title)}</h1>${body}</main>`, status, { headers: extra });
}
export function sameOrigin(r:Request) {
  const previewHost=process.env.VERCEL_URL;
  const previewOrigin=process.env.VERCEL_ENV==="preview"
    && previewHost && /^[a-z0-9-]+\.vercel\.app$/i.test(previewHost)
    ? `https://${previewHost}`
    : undefined;
  const configured=process.env.AMBARISH_BOOKING_ORIGIN || previewOrigin;
  if(configured){
    try {
      const u=new URL(configured);
      if(u.origin!==configured || (process.env.NODE_ENV==="production" && u.protocol!=="https:")) return false;
      return r.headers.get("origin")===u.origin;
    }catch{return false;}
  }
  return process.env.NODE_ENV!=="production" && r.headers.get("origin")===new URL(r.url).origin;
}
export async function boundedForm(r:Request):Promise<URLSearchParams>{
  if(!r.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!r.body) throw new Error("Invalid form");
  const reader=r.body.getReader();let size=0;const out:Uint8Array[]=[];
  while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>4096){await reader.cancel();throw new Error("Form too large");}out.push(x.value);}
  return new URLSearchParams(Buffer.concat(out).toString("utf8"));
}
