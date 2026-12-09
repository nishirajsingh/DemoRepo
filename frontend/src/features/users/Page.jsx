import React,{useEffect,useState,useRef} from 'react';
import {api} from '../../services/api';
const roles=['Sales Representative','Sales Manager','Marketing Manager','Admin'];
export default function Users(){
 const [items,setItems]=useState([]),[error,setError]=useState(''),[success,setSuccess]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[revision,refresh]=useState(0);
 const pending=useRef(false),submission=useRef(null);
 useEffect(()=>()=>submission.current?.abort(),[]);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);
  api('/users',{signal:controller.signal}).then(d=>{if(!controller.signal.aborted)setItems(d.items)}).catch(e=>{if(!controller.signal.aborted)setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return ()=>controller.abort();
 },[revision]);
 async function create(e){
  e.preventDefault();if(pending.current)return;
  const form=e.currentTarget,data=Object.fromEntries(new FormData(form));
  data.name=data.name.trim();data.email=data.email.trim().toLowerCase();
  setError('');setSuccess('');
  if(!data.name||data.password.length<12||new TextEncoder().encode(data.password).length>72){setError('Enter a name and a password of at least 12 characters and at most 72 UTF-8 bytes.');return}
  pending.current=true;setSaving(true);const controller=new AbortController();submission.current=controller;
  try{await api('/auth/register',{method:'POST',body:JSON.stringify(data),signal:controller.signal});if(!controller.signal.aborted){form.reset();setSuccess('User created successfully.');refresh(n=>n+1)}}
  catch(e){if(!controller.signal.aborted)setError(e.message)}
  finally{pending.current=false;if(!controller.signal.aborted)setSaving(false)}
 }
 return <section><div className="heading"><div><small className="eyebrow">WORKSPACE ADMINISTRATION</small><h1>Team members</h1><p className="muted">Create and manage workspace access.</p></div><button className="secondary" onClick={()=>{setError('');refresh(n=>n+1)}} disabled={loading}>Refresh</button></div>
 <form className="panel form" onSubmit={create}><label>Full name<input name="name" required maxLength={120} autoComplete="off"/></label><label>Email<input name="email" type="email" required maxLength={254} autoComplete="off"/></label><label>Password<input name="password" type="password" required minLength={12} autoComplete="new-password" aria-describedby="password-hint"/><small id="password-hint">At least 12 characters, maximum 72 UTF-8 bytes.</small></label><label>Role<select name="role" defaultValue={roles[0]}>{roles.map(r=><option key={r}>{r}</option>)}</select></label><button disabled={saving}>{saving?'Creating…':'Create user'}</button></form>
 {error&&<p className="error" role="alert">{error}</p>}{success&&<p role="status">{success}</p>}
 {loading?<p role="status">Loading team members…</p>:items.length?<div className="table"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>ID</th></tr></thead><tbody>{items.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u._id}</td></tr>)}</tbody></table></div>:<p>No team members found.</p>}</section>
}
