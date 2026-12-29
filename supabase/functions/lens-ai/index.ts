import { createClient } from 'npm:@supabase/supabase-js@2'
import { encodeBase64 } from 'jsr:@std/encoding/base64'
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'}
const say=(answer:string)=>Response.json({answer},{headers:cors})
const ABOUT='LensByAdnan is the personal photography gallery of Adnan. Visitors open a photo to like (login needed), download or share it, and filter by category.'
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers:cors})
 try{
  const {question,photoId}=await req.json()
  if(typeof question!=='string'||question.length>500) return say('Please ask a shorter question.')
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const ip=req.headers.get('x-forwarded-for')?.split(',')[0]??'unknown'
  const since=new Date(Date.now()-3600e3).toISOString()
  const count=()=>db.from('ai_hits').select('*',{count:'exact',head:true}).gte('at',since)
  const [mine,all]=await Promise.all([count().eq('ip',ip),count()])
  if((mine.count??0)>=15||(all.count??0)>=100) return say('Lens AI is busy. Try again in an hour.')
  await db.from('ai_hits').insert({ip})
  const parts:any[]=[{text:question}]
  if(photoId){
   const {data:p}=await db.from('photos').select('title,description,thumbnail_url').eq('id',photoId).eq('is_published',true).is('deleted_at',null).single()
   if(p){
    const {data:f}=await db.storage.from('photos').download(p.thumbnail_url)
    parts.push({text:`Selected photo: ${p.title}. ${p.description}`})
    if(f) parts.push({inline_data:{mime_type:'image/jpeg',data:encodeBase64(await f.arrayBuffer())}})
   }
  }
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${Deno.env.get('GEMINI_MODEL')}:generateContent`,{
   method:'POST',headers:{'content-type':'application/json','x-goog-api-key':Deno.env.get('GEMINI_API_KEY')!},
   body:JSON.stringify({system_instruction:{parts:[{text:`You are Lens AI, friendly and concise. Only discuss photography, the shown image and this website. Never invent facts about the photographer, places or camera settings. ${ABOUT}`}]},contents:[{role:'user',parts}]})})
  if(r.status===429) return say('My free quota is used up for now. Please try later.')
  if(!r.ok) return say('I could not answer just now. Please try again.')
  const j=await r.json()
  return say(j.candidates?.[0]?.content?.parts?.map((x:any)=>x.text).join('')||'I have no answer for that.')
 }catch{ return say('Something went wrong. Please try again.') }
})
