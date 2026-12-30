import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const headers={"Access-Control-Allow-Origin":Deno.env.get("ALLOWED_ORIGIN")??"https://academy.investmentguru.com.np","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers});
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!token)return reply({error:"Sign in required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {data:{user},error:authError}=await db.auth.getUser(token);
 if(authError||!user)return reply({error:"Invalid session"},401);
 const {data:actor}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(actor?.role!=="admin")return reply({error:"Admin access required"},403);
 let body;try{body=await req.json();}catch{return reply({error:"Invalid request"},400);}
 if(!body.user_id||body.user_id===user.id||!["verify","delete"].includes(body.action))return reply({error:"Invalid action"},400);
 const {data:target}=await db.from("profiles").select("role").eq("id",body.user_id).maybeSingle();
 if(target?.role!=="student")return reply({error:"Student not found"},404);
 const result=body.action==="delete"?await db.auth.admin.deleteUser(body.user_id):await db.from("profiles").update({verified_at:new Date().toISOString()}).eq("id",body.user_id);
 if(result.error)return reply({error:"Unable to complete action"},400);
 return reply({success:true});
});
