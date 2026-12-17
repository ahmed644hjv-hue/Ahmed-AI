const input = document.getElementById("userInput");
const chat = document.getElementById("chat");
const sendButton = document.getElementById("sendButton");
const historyEl = document.getElementById("chatHistory");
let isThinking = false, selectedFile = null, abortCtrl = null;
let chats = JSON.parse(localStorage.getItem("ahmedAIChats") || "[]");
let currentChatId = localStorage.getItem("ahmedAICurrentChat") || null;

/* ============ AUTH ============ */
let authMode = 'login';
function getUsers(){ try{ return JSON.parse(localStorage.getItem("ahmedAIUsers")||"[]") }catch(e){ return [] } }
function saveUsers(u){ localStorage.setItem("ahmedAIUsers", JSON.stringify(u)); }
function getSession(){ try{ return JSON.parse(localStorage.getItem("ahmedAISession")||"null") }catch(e){ return null } }
function setSession(u){ localStorage.setItem("ahmedAISession", JSON.stringify({name:u.name,email:u.email,provider:u.provider||"email"})); }
function openAuth(mode){ authMode = mode || 'login'; switchAuthTab(authMode); document.getElementById("authPopup").style.display = "flex"; }
function closeAuth(){ document.getElementById("authPopup").style.display = "none"; document.getElementById("authError").textContent = ""; }
function switchAuthTab(mode){
  authMode = mode;
  document.getElementById("tabLogin").classList.toggle("active", mode==="login");
  document.getElementById("tabSignup").classList.toggle("active", mode==="signup");
  document.getElementById("signupNameField").style.display = mode==="signup" ? "block" : "none";
  document.getElementById("authTitle").textContent = mode==="login" ? "Welcome back" : "Create your account";
  document.getElementById("authSubtitle").textContent = mode==="login" ? "Log in to continue to Ahmed AI" : "Join Ahmed AI - it's free";
  document.getElementById("authSubmit").textContent = mode==="login" ? "Log In →" : "Sign Up →";
  document.getElementById("authError").textContent = "";
}
function submitAuth(){
  const name = document.getElementById("authName").value.trim();
  const email = document.getElementById("authEmail").value.trim().toLowerCase();
  const pass = document.getElementById("authPassword").value;
  const err = document.getElementById("authError");
  if(!email || !email.includes("@")){ err.textContent = "Enter a valid email."; return; }
  if(!pass || pass.length < 6){ err.textContent = "Password must be at least 6 characters."; return; }
  if(authMode==="signup" && !name){ err.textContent = "Enter your name."; return; }
  let users = getUsers();
  const found = users.find(u => u.email === email);
  if(authMode==="signup"){
    if(found){ err.textContent = "Account already exists. Please Log In."; return; }
    users.push({name, email, hash: btoa(pass)}); saveUsers(users);
    setSession({name, email, provider:"email"}); updateAuthUI(); closeAuth(); toast("Account created! Welcome, " + name + " 🎉");
  } else {
    if(!found){ err.textContent = "No account found. Please Sign Up first."; return; }
    if(found.hash !== btoa(pass)){ err.textContent = "Wrong password. Try again."; return; }
    setSession(found); updateAuthUI(); closeAuth(); toast("Welcome back, " + found.name + " 👋");
  }
}
function loginWithGoogle(){
  const name = prompt("Google demo - enter your name:");
  if(!name) return;
  const email = name.toLowerCase().replace(/\s+/g,".") + "@gmail.com";
  setSession({name, email, provider:"google"}); updateAuthUI(); closeAuth(); toast("Signed in with Google (demo)");
}
function logout(){ localStorage.removeItem("ahmedAISession"); updateAuthUI(); toast("Logged out!"); }
function updateAuthUI(){
  const s = getSession(); const logged = !!s;
  document.getElementById("loggedOutBox").style.display = logged ? "none" : "block";
  document.getElementById("loggedInBox").style.display = logged ? "block" : "none";
  document.getElementById("topAuth").style.display = logged ? "none" : "flex";
  if(logged){
    document.getElementById("userName").textContent = s.name;
    document.getElementById("userEmail").textContent = s.email;
    document.getElementById("userAvatar").textContent = s.name.charAt(0).toUpperCase();
  }
}

/* ============ CHAT ============ */
function toast(m){ const t=document.getElementById("toast"); if(!t) return; t.textContent=m; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2200); }
function saveChats(){ localStorage.setItem("ahmedAIChats", JSON.stringify(chats.slice(-20))); if(currentChatId) localStorage.setItem("ahmedAICurrentChat", currentChatId); }
function currentChat(){ return chats.find(c=>c.id===currentChatId); }
function ensureChat(firstText){ if(currentChat()) return currentChat(); const c={id:Date.now().toString(), title:(firstText||"New Chat").slice(0,32)||"New Chat", messages:[]}; chats.unshift(c); currentChatId=c.id; saveChats(); renderHistory(); return c; }
function renderHistory(){
  if(!historyEl) return; historyEl.innerHTML="";
  if(!chats.length){ historyEl.innerHTML='<div class="empty-history">No chats yet - start one!</div>'; return; }
  chats.forEach(c=>{ const b=document.createElement("button"); b.textContent="💬 "+c.title; b.className=c.id===currentChatId?"active":""; b.onclick=()=>openChat(c.id); historyEl.appendChild(b); });
}
function openChat(id){ currentChatId=id; saveChats(); renderHistory(); const c=currentChat(); chat.innerHTML=""; if(!c||!c.messages.length){ showWelcome(); return; } c.messages.forEach(m=>addMessage(m.text, m.type, null, false)); }
function showWelcome(){ chat.innerHTML=`<div class="welcome"><div class="welcome-icon">🤖</div><h1>Welcome to Ahmed AI</h1><p>Your personal AI assistant.<br>Ask me anything!</p></div>`; }
function persist(text,type){ const c=ensureChat(text); if(type==="user"&&c.messages.length===0) c.title=text.slice(0,32); c.messages.push({text,type}); saveChats(); renderHistory(); }

async function sendMessage(fileOverride=null){
  if(isThinking){ if(abortCtrl) abortCtrl.abort(); return; }
  const text=input.value.trim(); const fileToSend=fileOverride||selectedFile;
  if(!text && !fileToSend) return;
  isThinking=true; addMessage(text,"user",fileToSend); persist(text,"user"); input.value=""; showTyping();
  if(sendButton) sendButton.textContent="■";
  try{
    abortCtrl=new AbortController();
    const fd=new FormData(); fd.append("message",text); if(fileToSend) fd.append("file",fileToSend);
    const res=await fetch("/ask",{method:"POST",body:fd,signal:abortCtrl.signal});
    const data=await res.json().catch(()=>({})); removeTyping();
    if(!res.ok) throw new Error(data.error||"Server error");
    addMessage(data.answer||"No answer received.","ai"); persist(data.answer||"","ai");
    if(!fileOverride) selectedFile=null; input.placeholder="Message Ahmed AI...";
  }catch(e){
    removeTyping();
    if(e.name==="AbortError"){ addMessage("⏹ Stopped.","ai"); }
    else{ addMessage("❌ Ahmed AI could not process your request. Check server and try again.","ai"); }
  }finally{ isThinking=false; abortCtrl=null; if(sendButton){ sendButton.disabled=false; sendButton.textContent="➤"; } input.focus(); }
}

input.addEventListener("keydown", e=>{ if(e.key==="Enter"){ e.preventDefault(); sendMessage(); } });

function addMessage(text,type,file=null,scroll=true){
  const w=document.querySelector(".welcome"); if(w) w.remove();
  const msg=document.createElement("div"); msg.className="message "+type;
  const av=document.createElement("div"); av.className="avatar"; av.textContent=type==="ai"?"🤖":"👤";
  const bub=document.createElement("div"); bub.className="bubble";
  const nm=document.createElement("strong"); nm.textContent=type==="ai"?"Ahmed AI":"You"; bub.appendChild(nm);
  if(file && type==="user"){
    const url=URL.createObjectURL(file);
    if(file.type.startsWith("image/")){
      const im=document.createElement("img"); im.src=url; im.alt=file.name;
      Object.assign(im.style,{maxWidth:"100%",maxHeight:"400px",borderRadius:"12px",display:"block",marginTop:"8px",cursor:"pointer"});
      im._ahmedFile=file; im.onclick=()=>showMediaQuestionBar(im._ahmedFile,"picture"); bub.appendChild(im);
    } else if(file.type.startsWith("video/")){
      const v=document.createElement("video"); v.src=url; v.controls=true;
      Object.assign(v.style,{maxWidth:"100%",maxHeight:"400px",borderRadius:"12px",display:"block",marginTop:"8px",cursor:"pointer"});
      v._ahmedFile=file; v.onclick=()=>showMediaQuestionBar(v._ahmedFile,"video"); bub.appendChild(v);
    } else {
      const card=document.createElement("div"); card.className="file-chip"; card.textContent="📄 "+file.name; card._ahmedFile=file; card.onclick=()=>showMediaQuestionBar(card._ahmedFile,"file"); bub.appendChild(card);
    }
  }
  if(text){ const p=document.createElement("p"); p.textContent=text; bub.appendChild(p); }
  if(type==="ai" && text){
    const acts=document.createElement("div"); acts.className="msg-actions";
    const cp=document.createElement("button"); cp.textContent="📋 Copy"; cp.onclick=()=>{ navigator.clipboard.writeText(text).then(()=>toast("Copied!")); };
    const sp=document.createElement("button"); sp.textContent="🔊 Speak"; sp.onclick=()=>{ speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); };
    acts.append(cp,sp); bub.appendChild(acts);
  }
  msg.append(av,bub); chat.appendChild(msg); if(scroll) chat.scrollTop=chat.scrollHeight;
}

/* MEDIA QUESTION BAR */
let mediaQuestionBar=null, mediaQuestionInput=null, selectedMediaForQuestion=null;
function showMediaQuestionBar(file,mediaType){
  if(!file) return; removeMediaQuestionBar(); selectedMediaForQuestion=file;
  mediaQuestionBar=document.createElement("div"); mediaQuestionBar.id="mediaQuestionBar";
  Object.assign(mediaQuestionBar.style,{position:"fixed",left:"50%",bottom:"25px",transform:"translateX(-50%)",width:"min(500px,calc(100% - 40px))",background:"#11182b",border:"1px solid rgba(255,255,255,.15)",borderRadius:"16px",padding:"10px",display:"flex",alignItems:"center",gap:"8px",zIndex:"9999"});
  mediaQuestionInput=document.createElement("input"); mediaQuestionInput.type="text";
  mediaQuestionInput.placeholder = mediaType==="video" ? "Ask about this video" : mediaType==="file" ? "Ask about this file" : "Ask about this picture";
  Object.assign(mediaQuestionInput.style,{flex:"1",minWidth:"0",border:"none",outline:"none",background:"transparent",color:"inherit",padding:"10px",fontSize:"15px"});
  const ask=document.createElement("button"); ask.type="button"; ask.textContent="➤"; ask.onclick=sendMediaQuestion;
  mediaQuestionInput.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); sendMediaQuestion(); } if(e.key==="Escape") removeMediaQuestionBar(); });
  mediaQuestionBar.append(mediaQuestionInput,ask); document.body.appendChild(mediaQuestionBar); mediaQuestionInput.focus();
}
async function sendMediaQuestion(){
  if(isThinking || !selectedMediaForQuestion) return;
  const q=mediaQuestionInput ? mediaQuestionInput.value.trim() : ""; if(!q) return;
  const file=selectedMediaForQuestion; removeMediaQuestionBar(); isThinking=true; addMessage(q,"user"); persist(q,"user"); showTyping();
  try{ const fd=new FormData(); fd.append("message",q); fd.append("file",file);
    const res=await fetch("/ask",{method:"POST",body:fd}); const data=await res.json(); removeTyping();
    if(!res.ok) throw new Error("Server error"); addMessage(data.answer,"ai"); persist(data.answer,"ai");
  }catch(e){ removeTyping(); addMessage("❌ Ahmed AI could not process this media.","ai"); }
  finally{ isThinking=false; input.focus(); }
}
function removeMediaQuestionBar(){ if(mediaQuestionBar){ mediaQuestionBar.remove(); mediaQuestionBar=null; } mediaQuestionInput=null; selectedMediaForQuestion=null; }

function showTyping(){ if(document.getElementById("typing")) return; const t=document.createElement("div"); t.id="typing"; t.className="message ai"; t.innerHTML=`<div class="avatar">🤖</div><div class="bubble"><strong>Ahmed AI</strong><p class="typing-dots"><span></span><span></span><span></span></p></div>`; chat.appendChild(t); chat.scrollTop=chat.scrollHeight; }
function removeTyping(){ const t=document.getElementById("typing"); if(t) t.remove(); }
function askQuestion(q){ if(isThinking) return; input.value=q; sendMessage(); }
function newChat(){ if(isThinking) return; removeMediaQuestionBar(); currentChatId=null; localStorage.removeItem("ahmedAICurrentChat"); showWelcome(); input.value=""; selectedFile=null; const fi=document.getElementById("fileInput"); if(fi) fi.value=""; input.placeholder="Message Ahmed AI..."; input.focus(); renderHistory(); }
function clearChat(){ if(!confirm("Clear this chat?")) return; const c=currentChat(); if(c){ c.messages=[]; saveChats(); } newChat(); }
function toggleSidebar(){ document.getElementById("sidebar")?.classList.toggle("open"); }
function loadChat(name){ if(isThinking) return; newChat(); addMessage("You selected "+name+". What would you like to learn?","ai"); }
function showSettings(){ const p=document.getElementById("settingsPopup"); if(p) p.style.display="flex"; }
function closePopup(){ const p=document.getElementById("settingsPopup"); if(p) p.style.display="none"; }
function showAbout(){ alert("Ahmed AI 🤖\n\nYour personal AI assistant.\nPowered by Gemini."); }
function toggleUploadMenu(){ document.getElementById("uploadMenu")?.classList.toggle("show"); }
function selectFile(type){ const fi=document.getElementById("fileInput"); if(!fi) return; fi.accept=type; fi.click(); document.getElementById("uploadMenu")?.classList.remove("show"); }
function handleFileSelect(e){
  const f=e.target.files[0]; if(!f) return;
  if(f.size > 10*1024*1024){ toast("File too big - max 10MB"); e.target.value=""; return; }
  selectedFile=f; input.placeholder="Ask Ahmed AI about "+f.name;
  if(input.value.trim()==="") sendMessage(); e.target.value="";
}
function toggleTheme(){ document.body.classList.toggle("light-mode"); }
function startDictation(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ toast("Voice not supported in this browser"); return; }
  const r=new SR(); r.lang="en-IN"; r.continuous=false; r.interimResults=false;
  r.onstart=()=>document.getElementById("voiceButton")?.classList.add("listening");
  r.onresult=e=>{ input.value+=(input.value?" ":"")+e.results[0][0].transcript; };
  r.onerror=()=>toast("I couldn't hear you. Try again.");
  r.onend=()=>document.getElementById("voiceButton")?.classList.remove("listening");
  r.start();
}
function showThemeOptions(){ const o=document.getElementById("themeOptions"); if(o) o.style.display=o.style.display==="none"?"block":"none"; }
function showSurfaceColors(){ const c=document.getElementById("surfaceColors"); if(c) c.style.display=c.style.display==="none"?"flex":"none"; }
function setTheme(t){ document.body.classList.toggle("light-mode", t==="light"); document.body.classList.toggle("dark-mode", t==="dark"); localStorage.setItem("ahmedAITheme", t); }
function setSurfaceColor(color){ ["blue","purple","green","orange","red","pink"].forEach(i=>document.body.classList.remove("surface-"+i)); document.body.classList.add("surface-"+color); localStorage.setItem("ahmedAISurface", color); }

document.addEventListener("click", e=>{
  const m=document.getElementById("uploadMenu"), b=document.getElementById("plusButton");
  if(m && m.classList.contains("show") && !m.contains(e.target) && e.target!==b) m.classList.remove("show");
  const p=document.getElementById("settingsPopup"); if(p && p.style.display==="flex" && e.target===p) closePopup();
  const a=document.getElementById("authPopup"); if(a && a.style.display==="flex" && e.target===a) closeAuth();
});
document.addEventListener("DOMContentLoaded", ()=>{
  const sc=localStorage.getItem("ahmedAISurface"); if(sc) setSurfaceColor(sc);
  const st=localStorage.getItem("ahmedAITheme"); if(st) setTheme(st);
  updateAuthUI(); renderHistory();
  if(currentChatId && currentChat()) openChat(currentChatId);
});
