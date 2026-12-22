export type ComponentRequest = {productId:string;quantity:number};
export function validateOffer(input: unknown) {
  if(!input || typeof input!=="object") throw new Error("Invalid offer");
  const x=input as Record<string,unknown>;
  const title=String(x.title ?? "").trim(),description=String(x.description ?? "").trim(),badge=String(x.badge ?? "").trim();
  if(!title||title.length>100||description.length>300||badge.length>35)throw new Error("Enter a valid title, description and badge.");
  const currency=(value:unknown)=>{const s=String(value??"");if(!/^\d{1,7}(\.\d{1,2})?$/.test(s)||Number(s)<=0)throw new Error("Use a positive price with at most two decimals.");return Number(s).toFixed(2)};
  const price=currency(x.price),compareAt=x.compareAt?currency(x.compareAt):null;
  if(compareAt&&Number(compareAt)<Number(price))throw new Error("Compare-at price must not be lower than offer price.");
  if(!Array.isArray(x.components)||x.components.length<2||x.components.length>30)throw new Error("Select 2 to 30 different products.");
  const seen=new Set<string>();
  const components=x.components.map((c:ComponentRequest)=>{
    if(!c||!/^gid:\/\/shopify\/Product\/\d+$/.test(c.productId)||!Number.isInteger(c.quantity)||c.quantity<1||c.quantity>30||seen.has(c.productId))throw new Error("Invalid or duplicate component.");
    seen.add(c.productId); return {productId:c.productId,quantity:c.quantity};
  });
  return {title,description,badge,price,compareAt,components};
}
