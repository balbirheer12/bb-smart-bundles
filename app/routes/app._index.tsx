import {useState} from "react";
import type {ActionFunctionArgs, LoaderFunctionArgs} from "react-router";
import {Form,useFetcher,useLoaderData} from "react-router";
import {authenticate} from "../shopify.server";
import db from "../db.server";
import {getPlan,planSelectionUrl} from "../lib/billing.server";
import {catalog,createBundle,refreshBundle} from "../lib/bundles.server";
import "../styles.css";

export const loader=async({request}:LoaderFunctionArgs)=>{
  const {admin,session,redirect}=await authenticate.admin(request);
  const plan=await getPlan(admin,session.shop);
  if(!plan)return redirect(planSelectionUrl(session.shop),{target:"_top"});
  const url=new URL(request.url);
  const search=(url.searchParams.get("q")||"").slice(0,100),after=url.searchParams.get("after");
  const [bundles,products]=await Promise.all([db.bundle.findMany({where:{shop:session.shop},orderBy:{createdAt:"desc"}}),catalog(admin,search,after)]);
  return {bundles,products,search,plan};
};
export const action=async({request}:ActionFunctionArgs)=>{
  const {admin,session,redirect}=await authenticate.admin(request);
  const plan=await getPlan(admin,session.shop);
  if(!plan)return redirect(planSelectionUrl(session.shop),{target:"_top"});
  try{
    const form=await request.formData(),intent=form.get("intent");
    if(intent==="create"){await createBundle(admin,session.shop,JSON.parse(String(form.get("offer"))),plan.limit);return {ok:true,message:"Bundle creation submitted. Refresh status to finish pricing."}}
    if(intent==="refresh"){await refreshBundle(admin,session.shop,String(form.get("id")));return {ok:true,message:"Bundle status updated."}}
    return {ok:false,message:"Unknown action."}
  }catch(e){return {ok:false,message:e instanceof Error?e.message:"Request failed."}}
};
type Choice={productId:string;title:string;quantity:number;image:string};
export default function Dashboard(){
  const {bundles,products,search,plan}=useLoaderData<typeof loader>();
  const f=useFetcher<typeof action>();
  const [create,setCreate]=useState(false),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[badge,setBadge]=useState(""),[price,setPrice]=useState(""),[compareAt,setCompareAt]=useState(""),[choices,setChoices]=useState<Choice[]>([]);
  const [query,setQuery]=useState(search);
  const busy=f.state!=="idle";
  const money=(s:string)=>new Intl.NumberFormat(undefined,{style:"currency",currency:products.currency}).format(Number(s));
  return <div className="bb-app">
   <header className="bb-header"><div className="bb-brand"><span className="bb-logomark">BB</span><div><b>Smart Bundles</b><small>{plan.name} · Shopify merchant workspace</small></div></div><a href="/app/additional" className="bb-secondary">Pricing & setup</a></header>
   <main className="bb-main">
    <div className="bb-heading"><div><span className="bb-eyebrow">YOUR BUNDLE WORKSPACE</span><h1>Make more of every order.</h1><p>Create native Shopify bundles with real component inventory.</p></div><button className="bb-primary" onClick={()=>setCreate(!create)}>{create?"Close editor":"+ Create bundle"}</button></div>
    <div className="bb-stats"><div><span>Bundle offers</span><strong>{bundles.length}</strong></div><div><span>Ready for publishing</span><strong>{bundles.filter(b=>b.status==="READY").length}</strong></div><div><span>In progress</span><strong>{bundles.filter(b=>!["READY","FAILED","CHECK_REQUIRED"].includes(b.status)).length}</strong></div></div>
    {f.data&&<div role="status" className={f.data.ok?"bb-notice":"bb-error"}>{f.data.message}</div>}
    {create&&<section className="bb-panel"><h2>Create a bundle</h2><p>Choose component products and their quantities. Shopify creates the parent product and calculates inventory. Up to three variant option groups are supported in this version.</p><div className="bb-editor">
     <div><label>Offer title<input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} placeholder="The Walk Kit"/></label><label>Description<input value={description} maxLength={300} onChange={e=>setDescription(e.target.value)} placeholder="Collar, leash, pouch and tag"/></label><label>Badge<input value={badge} maxLength={35} onChange={e=>setBadge(e.target.value)} placeholder="BEST VALUE"/></label><div className="bb-two"><label>Offer price ({products.currency})<input type="number" min=".01" step=".01" value={price} onChange={e=>setPrice(e.target.value)}/></label><label>Compare-at price<input type="number" min=".01" step=".01" value={compareAt} onChange={e=>setCompareAt(e.target.value)}/></label></div>
      <h3>Selected components</h3>{choices.length===0?<p>Select at least two products from your catalog.</p>:choices.map(c=><div className="bb-row" key={c.productId}><span>{c.title}</span><input aria-label={c.title+" quantity"} type="number" min="1" max="30" value={c.quantity} onChange={e=>setChoices(ch=>ch.map(x=>x.productId===c.productId?{...x,quantity:Math.max(1,Math.min(30,Math.floor(+e.target.value)))}:x))}/><button className="bb-secondary" onClick={()=>setChoices(ch=>ch.filter(x=>x.productId!==c.productId))}>Remove</button></div>)}
      <button disabled={busy||choices.length<2||!title.trim()||!price} className="bb-primary" onClick={()=>f.submit({intent:"create",offer:JSON.stringify({title,description,badge,price,compareAt,components:choices.map(({productId,quantity})=>({productId,quantity}))})},{method:"post"})}>{busy?"Submitting…":"Create Shopify bundle"}</button>
     </div><div><h3>Shopify products</h3><Form method="get" className="bb-search"><input name="q" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Shopify products"/><button className="bb-secondary">Search</button></Form>
      <div className="bb-catalog">{products.nodes.map(p=><div className="bb-row" key={p.id}>{p.featuredMedia?.preview?.image&&<img src={p.featuredMedia.preview.image.url} alt="" width="42" height="42"/>}<div><b>{p.title}</b><small>{p.status} · {p.options.map(o=>o.name).join(", ")}</small></div><button className="bb-secondary" disabled={p.status!=="ACTIVE"||choices.some(c=>c.productId===p.id)} onClick={()=>setChoices(c=>[...c,{productId:p.id,title:p.title,quantity:1,image:p.featuredMedia?.preview?.image?.url||""}])}>Add</button></div>)}</div>
      {products.pageInfo.hasNextPage&&<Form method="get"><input type="hidden" name="q" value={search}/><input type="hidden" name="after" value={products.pageInfo.endCursor||""}/><button className="bb-secondary">Next 50 products</button></Form>}
     </div></div></section>}
    <section className="bb-panel"><div className="bb-panel-heading"><div><h2>Your bundles</h2><p>Refresh pending offers. Open the finished product in Shopify to verify and publish.</p></div></div>
     {bundles.length===0?<div className="bb-empty"><h3>No bundles yet</h3><p>Create your first offer using your existing Shopify products.</p><button className="bb-primary" onClick={()=>setCreate(true)}>Create your first bundle</button></div>:bundles.map(b=><div className="bb-bundle" key={b.id}><div className="bb-bundle-icon">BB</div><div className="bb-grow"><b>{b.title}</b><small>{b.description||"Native Shopify bundle"}</small>{b.error&&<small className="bb-error">{b.error}</small>}</div><strong>{money(b.price)}</strong><span className={"bb-pill "+(b.status==="READY"?"ready":"")}>{b.status.replaceAll("_"," ")}</span>{b.productId&&<a className="bb-secondary" href={"shopify:admin/products/"+b.productId.split("/").pop()}>Open product</a>}{b.operationId&&b.status!=="READY"&&<button className="bb-secondary" disabled={busy} onClick={()=>f.submit({intent:"refresh",id:b.id},{method:"post"})}>Refresh status</button>}</div>)}
    </section>
    <section className="bb-banner"><div><h2>Show your offers on the storefront.</h2><p>Publish the native bundle products, then add the BB Smart Bundles app block and select them in the Theme Editor.</p></div><a className="bb-primary" href="shopify:admin/themes">Open themes</a></section>
   </main></div>;
}
