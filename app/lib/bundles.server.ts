import type {authenticate} from "../shopify.server";
import db from "../db.server";
import {validateOffer} from "./validation";
type Admin=Awaited<ReturnType<typeof authenticate.admin>>["admin"];
type Product={id:string;title:string;status:string;isBundle:boolean;featuredMedia:{preview:{image:{url:string}|null}|null}|null;options:{id:string;name:string;values:string[]}[]};
type GqlResult<T>={data?:T;errors?:{message:string}[]};
async function gql<T>(admin:Admin,query:string,variables?:Record<string,unknown>):Promise<T>{
  const r=await admin.graphql(query,{variables});
  const result=await r.json() as GqlResult<T>;
  if(!r.ok||result.errors?.length||!result.data)throw new Error(result.errors?.map(e=>e.message).join("; ")||"Shopify API request failed.");
  return result.data;
}
function check(errors?:{message:string}[]){if(errors?.length)throw new Error(errors.map(e=>e.message).join("; "))}
const productFields="id title status featuredMedia { preview { image { url } } } options { id name values }";
export async function catalog(admin:Admin,search:string,after:string|null){
  const data=await gql<{products:{nodes:Product[];pageInfo:{hasNextPage:boolean;endCursor:string|null}},shop:{currencyCode:string}}>(admin,`query Catalog($q:String,$after:String){shop{currencyCode} products(first:50,query:$q,after:$after){nodes{${productFields}} pageInfo{hasNextPage endCursor}}}`,{q:search||null,after});
  return {...data.products,currency:data.shop.currencyCode};
}
export async function createBundle(admin:Admin,shop:string,input:unknown,limit:number){
  const offer=validateOffer(input);
  const found=await gql<{nodes:(Product|null)[]}>(admin,`query Components($ids:[ID!]!){nodes(ids:$ids){... on Product{${productFields}}}}`,{ids:offer.components.map(x=>x.productId)});
  let options=0;
  const meta=offer.components.map((c,i)=>{
    const p=found.nodes[i];if(!p||p.id!==c.productId||p.status!=="ACTIVE")throw new Error("Component missing or inactive.");
    const selections=p.options.filter(o=>o.name!=="Title"||o.values.join()!=="Default Title").map(o=>({componentOptionId:o.id,name:(p.title.slice(0,25)+" "+o.name).slice(0,60),values:o.values}));
    options+=selections.length;
    return {productId:p.id,quantity:c.quantity,title:p.title,image:p.featuredMedia?.preview?.image?.url||"",optionSelections:selections};
  });
  if(options>3)throw new Error("Native bundle supports up to three option groups. Select fewer variant products for this version.");
  // Durable record first. A network failure after submission is flagged for manual reconciliation, not automatically retried.
  const row=await db.$transaction(async tx=>{
    const count=await tx.bundle.count({where:{shop,status:{not:"FAILED"}}});
    if(count>=limit)throw new Error("Bundle limit reached. Upgrade your plan.");
    return tx.bundle.create({data:{shop,title:offer.title,description:offer.description,badge:offer.badge,price:offer.price,compareAt:offer.compareAt,components:meta,status:"SUBMITTING"}});
  },{isolationLevel:"Serializable"});
  try{
    const data=await gql<{productBundleCreate:{productBundleOperation:{id:string;status:string}|null;userErrors:{message:string}[]}}>(admin,`mutation NewBundle($input:ProductBundleCreateInput!){productBundleCreate(input:$input){productBundleOperation{id status} userErrors{message}}}`,{input:{title:offer.title,components:meta.map(({productId,quantity,optionSelections})=>({productId,quantity,optionSelections}))}});
    check(data.productBundleCreate.userErrors);
    if(!data.productBundleCreate.productBundleOperation)throw new Error("Operation ID missing.");
    await db.bundle.update({where:{id:row.id},data:{operationId:data.productBundleCreate.productBundleOperation.id,status:"CREATING"}});
  }catch(e){await db.bundle.update({where:{id:row.id},data:{status:"CHECK_REQUIRED",error:e instanceof Error?e.message:"Submission failed"}});throw e}
}
export async function refreshBundle(admin:Admin,shop:string,id:string){
  const row=await db.bundle.findFirst({where:{shop,id}});if(!row||!row.operationId)throw new Error("No bundle operation found.");
  if(row.status==="READY")return;
  const op=await gql<{productOperation:{status:string;product:{id:string}|null;userErrors:{message:string}[]}|null}>(admin,`query Operation($id:ID!){productOperation(id:$id){... on ProductBundleOperation{status product{id} userErrors{message}}}}`,{id:row.operationId});
  if(!op.productOperation)throw new Error("Operation not found.");
  const job=op.productOperation;
  if(job.userErrors?.length){await db.bundle.update({where:{id},data:{status:"FAILED",error:job.userErrors.map(e=>e.message).join("; ")}});return}
  if(job.status!=="COMPLETE"||!job.product){await db.bundle.update({where:{id},data:{status:job.status}});return}
  const productId=job.product.id;
  await db.bundle.update({where:{id},data:{productId,status:"PRICING"}});
  await setPrices(admin,productId,row.price,row.compareAt);
  const m=await gql<{metafieldsSet:{userErrors:{message:string}[]}}>(admin,`mutation BundleMeta($fields:[MetafieldsSetInput!]!){metafieldsSet(metafields:$fields){userErrors{message}}}`,{fields:[
    {ownerId:productId,namespace:"bb_smart_bundles",key:"components",type:"json",value:JSON.stringify(row.components)},
    {ownerId:productId,namespace:"bb_smart_bundles",key:"description",type:"single_line_text_field",value:row.description||"Bundle offer"},
    {ownerId:productId,namespace:"bb_smart_bundles",key:"badge",type:"single_line_text_field",value:row.badge||"Bundle"},
  ]});check(m.metafieldsSet.userErrors);
  // Merchant publishes in Shopify only after verifying prices/options.
  await db.bundle.update({where:{id},data:{status:"READY",error:null}});
}
async function setPrices(admin:Admin,productId:string,price:string,compareAt:string|null){
  let cursor:string|null=null;
  do{
    const data:{product:{variants:{nodes:{id:string}[];pageInfo:{hasNextPage:boolean;endCursor:string|null}}}|null}=await gql(admin,`query BundleVariants($id:ID!,$after:String){product(id:$id){variants(first:100,after:$after){nodes{id} pageInfo{hasNextPage endCursor}}}}`,{id:productId,after:cursor});
    if(!data.product||!data.product.variants.nodes.length)throw new Error("Bundle variants not found.");
    const result=await gql<{productVariantsBulkUpdate:{userErrors:{message:string}[]}}>(admin,`mutation Price($id:ID!,$variants:[ProductVariantsBulkInput!]!){productVariantsBulkUpdate(productId:$id,variants:$variants){userErrors{message}}}`,{id:productId,variants:data.product.variants.nodes.map(v=>({id:v.id,price,compareAtPrice:compareAt}))});check(result.productVariantsBulkUpdate.userErrors);
    cursor=data.product.variants.pageInfo.hasNextPage?data.product.variants.pageInfo.endCursor:null;
  }while(cursor);
}
