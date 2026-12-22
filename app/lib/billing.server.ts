import type {authenticate} from "../shopify.server";
import {isBillingRequired} from "./billing-policy";
type Admin=Awaited<ReturnType<typeof authenticate.admin>>["admin"];
const plans:Record<string,{name:string;limit:number}>={starter_plan:{name:"Starter",limit:5},growth_plan:{name:"Growth",limit:25},pro_plan:{name:"Pro",limit:1000000}};
export function planSelectionUrl(shop:string) {
  const handle=process.env.SHOPIFY_APP_HANDLE;
  if(!handle||!/^[-a-z0-9]+$/.test(handle))throw new Error("App Pricing handle is not configured.");
  return "https://admin.shopify.com/store/"+encodeURIComponent(shop.replace(".myshopify.com",""))+"/charges/"+handle+"/pricing_plans";
}
export function billingEnabled(shop:string){return isBillingRequired(shop)}
type Subscription={items:{handle:string;price:{active:boolean}}[]};
const positiveCache=new Map<string,{until:number;plan:{name:string;limit:number}}>();
export async function getPlan(admin:Admin,shop:string){
  if(!billingEnabled(shop))return {name:"Development (no charge)",limit:1000000};
  const hit=positiveCache.get(shop);if(hit&&hit.until>Date.now())return hit.plan;
  if(!process.env.SHOPIFY_PARTNER_ORG_ID||!process.env.SHOPIFY_PARTNER_API_ACCESS_TOKEN||!process.env.SHOPIFY_APP_GID)throw new Error("Shopify App Pricing is not configured.");
  const sr=await admin.graphql("{ shop { id } }");
  const sd=await sr.json() as {data?:{shop?:{id:string}},errors?:unknown[]};
  if(!sr.ok||sd.errors?.length||!sd.data?.shop?.id)throw new Error("Unable to verify Shopify shop.");
  const response=await fetch("https://partners.shopify.com/"+encodeURIComponent(process.env.SHOPIFY_PARTNER_ORG_ID)+"/api/2026-07/graphql.json",{method:"POST",headers:{"Content-Type":"application/json","X-Shopify-Access-Token":process.env.SHOPIFY_PARTNER_API_ACCESS_TOKEN},body:JSON.stringify({query:"query ActiveSubscription($appId:ID!,$shopId:ID!){activeSubscription(appId:$appId,shopId:$shopId){items{handle price{active}}}}",variables:{appId:process.env.SHOPIFY_APP_GID,shopId:sd.data.shop.id}}),signal:AbortSignal.timeout(10000)});
  const result=await response.json() as {data?:{activeSubscription:Subscription|null},errors?:unknown[]};
  if(!response.ok||result.errors?.length||!result.data)throw new Error("Subscription verification temporarily unavailable. Try again.");
  if(!result.data.activeSubscription)return null;
  const item=result.data.activeSubscription.items.find(i=>i.price.active&&Object.hasOwn(plans,i.handle));
  if(!item)throw new Error("Your subscription does not match a configured BB plan. Contact support.");
  const plan=plans[item.handle];
  if(positiveCache.size>10000)positiveCache.clear();
  positiveCache.set(shop,{until:Date.now()+60_000,plan});
  return plan;
}
