const $=id=>document.getElementById(id);
const chatBox=$('chatBox'),input=$('messageInput'),sendBtn=$('sendBtn');
let mode='login',currentChatId=null,busy=false;
const getUsers=()=>JSON.parse(localStorage.getItem('ahmed_users')||'[]');
const setUsers=u=>localStorage.setItem('ahmed_users',JSON.stringify(u));
const getUser=()=>JSON.parse(localStorage.getItem('ahmed_session')||'null');
const setUser=u=>u?localStorage.setItem('ahmed_session',JSON.stringify(u)):localStorage.removeItem('ahmed_session');
const chatKey=()=>'ahmed_chats_'+(getUser()?.email||'guest');
const getChats=()=>JSON.parse(localStorage.getItem(chatKey())||'[]');
const setChats=c=>localStorage.setItem(chatKey(),JSON.stringify(c));
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2200)}
function esc(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function renderAuth(){
  const u=getUser();
  if(u){
    $('authArea').innerHTML=`<div class="user-card"><div class="user-avatar">${esc(u.name[0].toUpperCase())}</div><div class="user-info"><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div><button class="logout-btn" id="logoutBtn" title="Logout">↩</button></div>`;
    $('topAuth').innerHTML='';$('welcomeAuth').innerHTML='';
    $('logoutBtn').onclick=()=>{setUser(null);currentChatId=null;renderAuth();renderHistory();newChat(false);toast('Logged out')};
  }else{
    $('authArea').innerHTML=`<button class="auth-secondary" onclick="openAuth('login')">Log In</button><button class="auth-secondary" onclick="openAuth('signup')">Sign Up</button>`;
    $('topAuth').innerHTML=`<button class="top-login" onclick="openAuth('login')">Log In</button><button class="top-signup" onclick="openAuth('signup')">Sign Up</button>`;
    $('welcomeAuth').innerHTML=`<button class="welcome-login" onclick="openAuth('login')">Log In</button><button class="welcome-signup" onclick="openAuth('signup')">Sign Up Free</button>`;
  }
}
window.openAuth=function(m){mode=m;$('authError').textContent='';
  $('loginTab').classList.toggle('active',m==='login');$('signupTab').classList.toggle('active',m==='signup');
  $('nameWrap').style.display=m==='signup'?'block':'none';
  $('authTitle').textContent=m==='login'?'Welcome back':'Create account';
  $('authSub').textContent=m==='login'?'Log in to Ahmed AI':'Sign up for Ahmed AI';
  $('authSubmit').textContent=m==='login'?'Log In':'Sign Up';
  $('authPopup').style.display='flex';
};
$('loginTab').onclick=()=>openAuth('login');
$('signupTab').onclick=()=>openAuth('signup');
$('googleBtn').onclick=()=>toast('Google login coming next upgrade');
$('authSubmit').onclick=()=>{
  const name=$('authName').value.trim(),email=$('authEmail').value.trim().toLowerCase(),pass=$('authPassword').value;
  if(!email.includes('@'))return $('authError').textContent='Enter correct email';
  if(pass.length<4)return $('authError').textContent='Password minimum 4 letters';
  let users=getUsers();
  if(mode==='signup'){
    if(!name)return $('authError').textContent='Enter your name';
    if(users.find(x=>x.email===email))return $('authError').textContent='Account already exists. Log in.';
    users.push({name,email,pass});setUsers(users);setUser({name,email});
  }else{
    const u=users.find(x=>x.email===email&&x.pass===pass);
    if(!u)return $('authError').textContent='Wrong email or password. Sign up first.';
    setUser({name:u.name,email:u.email});
  }
  $('authPopup').style.display='none';currentChatId=null;renderAuth();renderHistory();newChat(false);toast('Welcome to Ahmed AI');
};

function renderHistory(){
  const chats=getChats(),box=$('chatHistory');
  box.innerHTML=chats.length?'':'<p class="empty-history">No chats yet - start one!</p>';
  chats.slice().reverse().forEach(c=>{
    const b=document.createElement('button');b.textContent=c.title;b.className=c.id===currentChatId?'active':'';
    b.onclick=()=>loadChat(c.id);box.appendChild(b);
  });
}
function welcomeHTML(){return `<div class="welcome" id="welcome"><div class="welcome-icon">🤖</div><h1>Welcome to Ahmed AI</h1><p>Your personal AI assistant.<br>Ask me anything!</p><div id="welcomeAuth" style="margin-top:18px;display:flex;gap:10px;justify-content:center"></div></div>`}
function newChat(save=true){currentChatId=null;chatBox.innerHTML=welcomeHTML();renderAuth();renderHistory();input.focus()}
function loadChat(id){
  const c=getChats().find(x=>x.id===id);if(!c)return;currentChatId=id;chatBox.innerHTML='';
  c.messages.forEach(m=>addMessage(m.role,m.text,false));renderHistory();
}
function saveMessage(role,text){
  let chats=getChats();
  if(!currentChatId){currentChatId=Date.now();chats.push({id:currentChatId,title:text.slice(0,35),messages:[]})}
  const c=chats.find(x=>x.id===currentChatId);c.messages.push({role,text});setChats(chats);renderHistory();
}
function addMessage(role,text,save=true){
  $('welcome')?.remove();
  const div=document.createElement('div');div.className='message '+role;
  div.innerHTML=`<div class="avatar">${role==='user'?'👤':'🤖'}</div><div class="bubble"><strong>${role==='user'?'You':'Ahmed AI'}</strong><p>${esc(text)}</p>${role==='ai'?'<div class="msg-actions"><button class="copyBtn">Copy</button><button class="speakBtn">🔊 Speak</button></div>':''}</div>`;
  chatBox.appendChild(div);chatBox.scrollTop=chatBox.scrollHeight;
  div.querySelector('.copyBtn')?.addEventListener('click',()=>{navigator.clipboard.writeText(text);toast('Copied')});
  div.querySelector('.speakBtn')?.addEventListener('click',()=>speechSynthesis.speak(new SpeechSynthesisUtterance(text)));
  if(save)saveMessage(role,text);
  return div;
}
async function send(text=input.value.trim()){
  if(!text||busy)return;busy=true;sendBtn.disabled=true;input.value='';
  addMessage('user',text);
  const typing=addMessage('ai','',false);
  typing.querySelector('p').innerHTML='<span class="typing-dots"><span></span><span></span><span></span></span>';
  try{
    const r=await fetch('/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text})});
    const d=await r.json().catch(()=>({}));
    const reply=d.reply||d.answer||d.response||d.message||'Sorry, no reply from server.';
    typing.remove();addMessage('ai',reply);
  }catch(e){typing.remove();addMessage('ai','Server is waking up. Wait 30 seconds and try again.')}
  busy=false;sendBtn.disabled=false;input.focus();
}
sendBtn.onclick=()=>send();
input.addEventListener('keydown',e=>{if(e.key==='Enter')send()});
document.querySelectorAll('.suggestions button').forEach(b=>b.onclick=()=>send(b.dataset.q));
$('newChatBtn').onclick=()=>newChat();
$('clearBtn').onclick=()=>newChat();
$('menuBtn').onclick=()=>$('sidebar').classList.toggle('open');
$('settingsBtn').onclick=()=>$('settingsPopup').style.display='flex';
$('aboutBtn').onclick=()=>$('aboutPopup').style.display='flex';
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).style.display='none');
document.querySelectorAll('.popup').forEach(p=>p.addEventListener('click',e=>{if(e.target===p)p.style.display='none'}));
$('themeBtn').onclick=()=>{document.body.classList.toggle('light-mode');localStorage.setItem('ahmed_theme',document.body.classList.contains('light-mode')?'light':'dark')};
if(localStorage.getItem('ahmed_theme')==='light')document.body.classList.add('light-mode');
$('plusBtn').onclick=e=>{e.stopPropagation();$('uploadMenu').classList.toggle('show')};
document.addEventListener('click',()=>$('uploadMenu').classList.remove('show'));
$('uploadBtn').onclick=()=>$('fileInput').click();
$('photoBtn').onclick=()=>{$('fileInput').accept='image/*';$('fileInput').click()};
$('fileInput').onchange=e=>{const f=e.target.files[0];if(f)toast(f.name+' selected')};
$('voiceBtn').onclick=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('Voice not supported in this browser');
  const r=new SR();r.lang='en-IN';$('voiceBtn').classList.add('listening');
  r.onresult=e=>input.value=e.results[0][0].transcript;
  r.onend=()=>$('voiceBtn').classList.remove('listening');r.start();
};
renderAuth();renderHistory();
