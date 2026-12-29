import {createClient} from '@supabase/supabase-js'
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export type Photo={id:string,title:string,description:string,image_url:string,thumbnail_url:string,category_id:number|null,is_published:boolean,deleted_at:string|null,created_at:string,src?:string}
export async function loadPhotos(page=0,cat=0,ids?:string[]){
 let q=db.from('photos').select('*').order('created_at',{ascending:false}).range(page*24,page*24+23)
 if(cat) q=q.eq('category_id',cat)
 if(ids) q=q.in('id',ids)
 const {data,error}=await q; if(error) throw error
 if(!data.length) return [] as Photo[]
 const s=await db.storage.from('photos').createSignedUrls(data.map(p=>p.thumbnail_url),3600)
 return data.map((p,i)=>({...p,src:s.data?.[i].signedUrl})) as Photo[]
}
export const check=({error}:{error:{message:string}|null})=>{if(error) alert(error.message); return !error}
