
function token(){ return localStorage.getItem('ss_token'); }
function user(){ try{return JSON.parse(localStorage.getItem('ss_user')||'null')}catch{return null} }
function saveSession(data){ localStorage.setItem('ss_token', data.token); localStorage.setItem('ss_user', JSON.stringify(data.user)); }
function logout(){ localStorage.clear(); location.href='index.html'; }
function toast(msg){ const t=document.getElementById('toast'); if(!t)return alert(msg); t.textContent=msg; t.style.display='block'; setTimeout(()=>t.style.display='none',2500); }

async function api(path, options={}){
  const headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if(token()) headers.Authorization = `Bearer ${token()}`;
  const res = await fetch(API_BASE_URL + path, {...options, headers});
  const data = await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
