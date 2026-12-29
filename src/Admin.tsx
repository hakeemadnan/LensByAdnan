import {useEffect,useState,FormEvent} from 'react'
import {db,loadPhotos,check,Photo} from './lib'
async function thumb(file:File){const b=await createImageBitmap(file),k=Math.min(1,900/b.width),c=document.createElement('canvas')
 c.width=b.width*k;c.height=b.height*k;c.getContext('2d')!.drawImage(b,0,0,c.width,c.height)
 return new Promise<Blob>(r=>c.toBlob(x=>r(x!),'image/jpeg',.82))}
export default function Admin({cats}:{cats:any[]}){
 const [list,setList]=useState<Photo[]>([]),[bin,setBin]=useState(false),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[stats,setStats]=useState<number[]>([]),[page,setPage]=useState(0)
 async function refresh(){setList(await loadPhotos(page))
  const n=await Promise.all(['photos','downloads','likes','profiles'].map(t=>db.from(t).select('*',{count:'exact',head:true})));setStats(n.map(r=>r.count??0))}
 useEffect(()=>{refresh()},[page])
 async function upload(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,f=new FormData(form);setBusy(true)
  for(const file of files){const id=crypto.randomUUID(),path=`${id}.${file.name.split('.').pop()}`,small=`${id}-thumb.jpg`,s=db.storage.from('photos')
   if(!check(await s.upload(path,file))||!check(await s.upload(small,await thumb(file)))) continue
   check(await db.from('photos').insert({title:String(f.get('title'))||file.name.replace(/\.\w+$/,''),description:f.get('description'),
    category_id:Number(f.get('cat')),tags:String(f.get('tags')).split(',').map(t=>t.trim()).filter(Boolean),image_url:path,thumbnail_url:small,is_published:f.has('pub')}))}
  form.reset();setFiles([]);setBusy(false);refresh()}
 const set=async(p:Photo,v:object)=>{if(check(await db.from('photos').update({...v,updated_at:new Date().toISOString()}).eq('id',p.id))) refresh()}
 async function destroy(ps:Photo[]){if(!ps.length||!confirm(`Permanently delete ${ps.length} photo(s)?`)) return
  for(const p of ps) if(check(await db.storage.from('photos').remove([p.image_url,p.thumbnail_url]))) check(await db.from('photos').delete().eq('id',p.id))
  refresh()}
 async function emptyBin(){const {data}=await db.from('photos').select('*').not('deleted_at','is',null);destroy(data??[])}
 return <main><h2>Dashboard</h2><p>{stats[0]} photos, {stats[1]} downloads, {stats[2]} likes, {stats[3]} users</p>
  <form className="upload" onSubmit={upload} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();setFiles([...e.dataTransfer.files].filter(f=>f.type.startsWith('image/')))}}>
   <label>Drop photos here or choose<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setFiles([...e.target.files??[]])}/></label>
   <div>{files.map(f=><img key={f.name} src={URL.createObjectURL(f)} width={80} alt={f.name}/>)}</div>
   <input name="title" placeholder="Title (blank uses filename)"/><input name="description" placeholder="Description"/><input name="tags" placeholder="Tags, comma separated"/>
   <select name="cat">{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
   <label><input type="checkbox" name="pub" defaultChecked/> Publish now</label><button disabled={busy||!files.length}>{busy?'Uploading…':'Upload'}</button></form>
  <button onClick={()=>setBin(!bin)}>{bin?'Show gallery photos':'Show Recycle Bin'}</button>{bin&&<button onClick={emptyBin}>Empty Recycle Bin</button>}
  {list.filter(p=>!!p.deleted_at===bin).map(p=><div className="row" key={p.id}><img src={p.src} alt=""/><span>{p.title}</span>
   {bin?<><button onClick={()=>set(p,{deleted_at:null})}>Restore</button><button onClick={()=>destroy([p])}>Delete forever</button></>:<>
    <button onClick={()=>{const title=prompt('Title',p.title);if(title===null)return;const description=prompt('Description',p.description);set(p,{title,description:description??p.description})}}>Edit</button>
    <button onClick={()=>set(p,{is_published:!p.is_published})}>{p.is_published?'Unpublish':'Publish'}</button>
    <button onClick={()=>set(p,{deleted_at:new Date().toISOString()})}>Move to bin</button></>}</div>)}
  <button disabled={!page} onClick={()=>setPage(page-1)}>Newer</button><button onClick={()=>setPage(page+1)}>Older</button></main>
}
