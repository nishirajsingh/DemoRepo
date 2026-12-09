export const base=(import.meta.env.VITE_API_URL||'http://localhost:4000').replace(/\/$/,'');
export async function api(path,options={}){
 const token=sessionStorage.getItem('token');
 const r=await fetch(base+'/api'+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers}});
 if(r.status===204)return null;
 const type=r.headers.get('content-type')||'';
 const data=type.includes('application/json')?await r.json():null;
 if(!r.ok){const e=new Error(data?.error||'Request failed (HTTP '+r.status+')');e.status=r.status;throw e}
 if(data===null)throw Error('Unexpected API response');
 return data;
}
