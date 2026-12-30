import {useEffect,useState,FormEvent} from 'react'
import {db,loadPhotos,check,Photo} from './lib'
import {FaEnvelope,FaInstagram} from 'react-icons/fa'
import Admin from './Admin'
export default function App(){
 const [view,setView]=useState('home'),[uid,setUid]=useState<string>(),[admin,setAdmin]=useState(false)
 const [cats,setCats]=useState<any[]>([]),[cat,setCat]=useState(0),[page,setPage]=useState(0)
 const [photos,setPhotos]=useState<Photo[]>([]),[likes,setLikes]=useState<string[]>([]),[open,setOpen]=useState<number>()
 useEffect(()=>{db.from('categories').select('*').order('name').then(r=>setCats(r.data??[]))
  const {data}=db.auth.onAuthStateChange((_,s)=>setUid(s?.user.id)); return ()=>data.subscription.unsubscribe()},[])
 useEffect(()=>{setAdmin(false);setLikes([]); if(!uid) return
  db.from('profiles').select('role').eq('id',uid).single().then(r=>setAdmin(r.data?.role==='admin'))
  db.from('likes').select('photo_id').eq('user_id',uid).then(r=>setLikes(r.data?.map(l=>l.photo_id)??[]))},[uid])
 useEffect(()=>{if(view==='admin') return
  let live=true
  loadPhotos(page,cat,view==='liked'?likes:undefined).then(d=>{
   const shown=d.filter(p=>p.is_published&&!p.deleted_at)
   if(live) setPhotos(o=>page?[...o,...shown]:shown)}).catch(e=>alert(e.message))
  return ()=>{live=false}},[view,cat,page,likes,uid])
 const go=(v:string)=>{setView(v);setPage(0);setOpen(undefined)}
 return <>
  <nav><img className="logo" src="/logo-nav.png" alt="LensByAdnan" onClick={()=>go('home')}/><span>
   <button onClick={()=>go('home')}>Explore</button>
   <button onClick={()=>document.getElementById('about')?.scrollIntoView({behavior:'smooth'})}>About</button>
   <button onClick={()=>document.getElementById('contact')?.scrollIntoView({behavior:'smooth'})}>Contact</button>
   {uid&&<button onClick={()=>go('liked')}>Liked</button>}
   {admin&&<button onClick={()=>go('admin')}>Dashboard</button>}
   <button onClick={()=>uid?(db.auth.signOut(),go('home')):go('login')}>{uid?'Log out':'Log in'}</button></span></nav>
  {view==='login'?<Login done={()=>go('home')}/>:view==='admin'&&admin?<Admin cats={cats}/>:<main>
   {view==='home'&&<header className="hero"><h1>Capturing Moments.<br/>Preserving Stories.</h1><p>Photographs by Adnan.</p></header>}
   <div className="chips">{[{id:0,name:'All'},...cats].map(c=><button key={c.id} className={cat===c.id?'on':''} onClick={()=>{setCat(c.id);setPage(0)}}>{c.name}</button>)}</div>
   <div className="grid">{photos.map((p,i)=><img key={p.id} src={p.src} alt={p.title} loading="lazy" tabIndex={0} onClick={()=>setOpen(i)} onKeyDown={e=>e.key==='Enter'&&setOpen(i)}/>)}</div>
   {!photos.length&&<p className="empty">No photographs here yet.</p>}
   {photos.length>=24*(page+1)&&<button onClick={()=>setPage(page+1)}>Load more</button>}
  </main>}
  {open!==undefined&&photos[open]&&<Viewer p={photos[open]} uid={uid} liked={likes.includes(photos[open].id)} setLikes={setLikes}
    move={d=>setOpen((open+d+photos.length)%photos.length)} close={()=>setOpen(undefined)} login={()=>go('login')}/>}
  <Chat photoId={open!==undefined?photos[open]?.id:undefined}/>
  <footer>
  <section id="about">
    <h2>About</h2>
    <p>I'm Adnan. I chase the beauty already written into existence, an infinity of stories hidden in its details. I wander with a lens, hoping to capture a fraction of its magnificence.</p>
  </section>
  <section id="contact">
    <h2>Contact</h2>
    <div className="social">
      <a href="mailto:lensbyadnan@gmail.com" aria-label="Email" title="lensbyadnan@gmail.com"><FaEnvelope/></a>
      <a href="https://instagram.com/poet.lens" target="_blank" rel="noreferrer" aria-label="Instagram" title="@poet.lens"><FaInstagram/></a>
    </div>
  </section>
</footer></>
}
function Viewer({p,uid,liked,setLikes,move,close,login}:{p:Photo,uid?:string,liked:boolean,setLikes:any,move:(d:number)=>void,close:()=>void,login:()=>void}){
 const [url,setUrl]=useState(p.src),[zoom,setZoom]=useState(false)
 useEffect(()=>{setUrl(p.src);setZoom(false);db.storage.from('photos').createSignedUrl(p.image_url,3600).then(r=>r.data&&setUrl(r.data.signedUrl))},[p.id])
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')close();if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
  addEventListener('keydown',k);return ()=>removeEventListener('keydown',k)})
 async function like(){if(!uid) return login()
  const r=liked?await db.from('likes').delete().match({user_id:uid,photo_id:p.id}):await db.from('likes').insert({user_id:uid,photo_id:p.id})
  if(check(r)) setLikes((l:string[])=>liked?l.filter(x=>x!==p.id):[...l,p.id])}
 async function download(){
  const {data,error}=await db.storage.from('photos').createSignedUrl(p.image_url,60,{download:`${p.title}.${p.image_url.split('.').pop()}`})
  if(error) return alert(error.message)
  await db.from('downloads').insert({photo_id:p.id,user_id:uid??null}); location.href=data.signedUrl}
 return <div className="viewer" role="dialog">
  <div className={zoom?'stage zoom':'stage'}><img src={url} alt={p.title} onClick={()=>setZoom(!zoom)}/></div>
  <div className="bar"><h2>{p.title}</h2><p>{p.description}<br/>By Adnan, {new Date(p.created_at).toLocaleDateString()}</p>
   <button onClick={()=>move(-1)}>Previous</button><button onClick={()=>move(1)}>Next</button>
   <button onClick={like}>{liked?'Unlike':'Like'}</button><button onClick={download}>Download</button>
   <button onClick={()=>navigator.share?navigator.share({title:p.title,url:location.href}):navigator.clipboard.writeText(location.href).then(()=>alert('Gallery link copied'))}>Share gallery</button>
   <button onClick={()=>document.documentElement.requestFullscreen?.()}>Full screen</button><button onClick={close}>Close</button></div></div>
}
function Login({done}:{done:()=>void}){
 const [join,setJoin]=useState(false)
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault()
  const f=new FormData(e.currentTarget),c={email:String(f.get('email')),password:String(f.get('password'))}
  const r=join?await db.auth.signUp(c):await db.auth.signInWithPassword(c)
  if(check(r)){if(join&&!r.data.session) alert('Check your email to confirm.'); done()}}
 return <form className="login" onSubmit={submit}><h2>{join?'Create account':'Log in'}</h2>
  <input name="email" type="email" placeholder="Email" required/><input name="password" type="password" placeholder="Password" minLength={8} required/>
  <button>{join?'Create account':'Log in'}</button><button type="button" onClick={()=>setJoin(!join)}>{join?'I have an account':'New here? Register'}</button></form>
}
function Chat({photoId}:{photoId?:string}){
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false)
 const [log,setLog]=useState(["Hey! I'm Lens AI. Want to know something about a photograph or explore the gallery? I'm here to help!"])
 async function send(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,q=String(new FormData(form).get('q')).trim()
  if(!q||busy) return; form.reset();setBusy(true);setLog(l=>[...l,'You: '+q])
  const {data,error}=await db.functions.invoke('lens-ai',{body:{question:q,photoId}})
  setLog(l=>[...l,error?'Lens AI is unavailable right now.':data.answer]);setBusy(false)}
 return <div className="chat">{show&&<div className="panel"><div>{log.map((m,i)=><p key={i}>{m}</p>)}{busy&&<p>Thinking…</p>}</div>
  <form onSubmit={send}><input name="q" maxLength={500} placeholder={photoId?'Ask about this photo':'Ask Lens AI'}/><button>Send</button></form></div>}
  <button onClick={()=>setShow(!show)}>Lens AI</button></div>
}
