import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";
export const action = async ({request}: ActionFunctionArgs) => {
  const {topic, shop} = await authenticate.webhook(request);
  // Bundle config stores product references only, not customer or order records.
  if(topic === "SHOP_REDACT"){
    await db.$transaction([db.bundle.deleteMany({where:{shop}}),db.session.deleteMany({where:{shop}})]);
  }
  return new Response(null,{status:200});
};
