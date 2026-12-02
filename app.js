(() => {
  const KEY = "claire-home-mk2-v03";
  const LEGACY_KEY = "claire-home-mk2-v02";
  const $ = (id) => document.getElementById(id);
  const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
  const initial = {tasks:[],projects:[{id:"himawari",name:"HIMAWARI",description:"店舗運営・情報整理"},{id:"crea",name:"PROJECT CREA",description:"TF-100 / ルアー開発"},{id:"study",name:"STUDY",description:"わな猟免許の学習"},{id:"claire",name:"PROJECT CLAIRE",description:"AI秘書の構築"}],memos:[]};
  let data = load(); let filter = "all"; let toastTimer;
  function load(){try{const v=JSON.parse(localStorage.getItem(KEY))||JSON.parse(localStorage.getItem(LEGACY_KEY));if(v&&Array.isArray(v.tasks)&&Array.isArray(v.projects)&&Array.isArray(v.memos)){return {...v,chatMessages:Array.isArray(v.chatMessages)?v.chatMessages:[]};}}catch(e){}return {...structuredClone(initial),chatMessages:[]};}
  function save(){localStorage.setItem(KEY,JSON.stringify(data));render();}
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function notify(s){const t=$("toast");t.textContent=s;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2300);}
  function dateLabel(){return new Intl.DateTimeFormat("ja-JP",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(new Date());}
  function taskMarkup(t){return `<li class="task-item ${t.done?"done":""}"><input type="checkbox" data-toggle="${t.id}" ${t.done?"checked":""} aria-label="完了"><span class="task-name">${esc(t.title)}</span><span class="priority">${t.priority===1?"HIGH":t.priority===3?"LOW":"NORMAL"}</span><button class="delete-btn" data-delete-task="${t.id}" aria-label="削除">×</button></li>`;}
  function projectMarkup(p){return `<div class="project-card"><div><b>${esc(p.name)}</b><small>${esc(p.description||"プロジェクト")}</small></div><button class="delete-btn" data-delete-project="${p.id}" aria-label="削除">×</button></div>`;}
  function render(){
    const open=data.tasks.filter(t=>!t.done).length;
    $("openCount").textContent=open;$("projectCount").textContent=data.projects.length;$("memoCount").textContent=data.memos.length;
    const homeTasks=data.tasks.filter(t=>!t.done).slice(0,5);$("homeTaskList").innerHTML=homeTasks.map(taskMarkup).join("");$("homeTaskEmpty").hidden=homeTasks.length>0;
    $("taskList").innerHTML=data.tasks.filter(t=>filter==="all"||(filter==="open"?!t.done:t.done)).map(taskMarkup).join("");$("taskEmpty").hidden=$("taskList").children.length>0;
    $("homeProjectList").innerHTML=data.projects.slice(0,4).map(projectMarkup).join("");$("homeProjectEmpty").hidden=data.projects.length>0;
    $("projectList").innerHTML=data.projects.map(projectMarkup).join("");$("projectEmpty").hidden=data.projects.length>0;
    $("memoList").innerHTML=data.memos.slice().reverse().map(m=>`<article class="memo-card"><button class="delete-btn" data-delete-memo="${m.id}" aria-label="削除">×</button><h4>${esc(m.title)}</h4><p>${esc(m.body)}</p><small>${esc(m.date)}</small></article>`).join("");$("memoEmpty").hidden=data.memos.length>0;
    document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===filter));
  }
  function addTask(value,priority=2){const title=value.trim();if(!title)return;data.tasks.unshift({id:uid(),title,priority:Number(priority),done:false,createdAt:new Date().toISOString()});save();notify("タスクを追加したよ");}
  $("todayLabel").textContent=dateLabel();
  $("quickTaskForm").addEventListener("submit",e=>{e.preventDefault();addTask($("quickTaskInput").value);$("quickTaskInput").value="";});
  $("taskForm").addEventListener("submit",e=>{e.preventDefault();addTask($("taskInput").value,$("taskPriority").value);$("taskInput").value="";});
  $("projectForm").addEventListener("submit",e=>{e.preventDefault();const name=$("projectInput").value.trim();if(!name)return;data.projects.push({id:uid(),name,description:"新規プロジェクト"});$("projectInput").value="";save();notify("プロジェクトを作成したよ");});
  $("memoForm").addEventListener("submit",e=>{e.preventDefault();const title=$("memoTitle").value.trim(),body=$("memoBody").value.trim();if(!title||!body)return;data.memos.push({id:uid(),title,body,date:dateLabel()});$("memoTitle").value="";$("memoBody").value="";save();notify("メモを保存したよ");});
  document.addEventListener("click",e=>{
    const toggle=e.target.closest("[data-toggle]");if(toggle){const t=data.tasks.find(x=>x.id===toggle.dataset.toggle);if(t){t.done=toggle.checked;save();notify(t.done?"タスク完了！":"未完了に戻したよ");}return;}
    const dt=e.target.closest("[data-delete-task]");if(dt){data.tasks=data.tasks.filter(x=>x.id!==dt.dataset.deleteTask);save();notify("タスクを削除したよ");return;}
    const dp=e.target.closest("[data-delete-project]");if(dp){if(confirm("このプロジェクトを削除しますか？")){data.projects=data.projects.filter(x=>x.id!==dp.dataset.deleteProject);save();}return;}
    const dm=e.target.closest("[data-delete-memo]");if(dm){if(confirm("このメモを削除しますか？")){data.memos=data.memos.filter(x=>x.id!==dm.dataset.deleteMemo);save();}return;}
    const tab=e.target.closest("[data-view]");if(tab){showView(tab.dataset.view);return;}
    const go=e.target.closest("[data-goto]");if(go)showView(go.dataset.goto);
    const f=e.target.closest("[data-filter]");if(f){filter=f.dataset.filter;render();}
  });
  function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===id));window.scrollTo({top:0,behavior:"smooth"});}
  function exportData(){const backup={...data};delete backup.chatConfig;const blob=new Blob([JSON.stringify({schema:"claire-home-mk2",version:3,exportedAt:new Date().toISOString(),data:backup},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="claire-home-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);notify("バックアップを書き出したよ");}
  $("exportBtn").addEventListener("click",exportData);$("settingsExport").addEventListener("click",exportData);
  $("importFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const d=parsed.data||parsed;if(!Array.isArray(d.tasks)||!Array.isArray(d.projects)||!Array.isArray(d.memos))throw new Error("invalid");if(!confirm("現在のデータを読み込んだ内容で置き換えますか？"))return;data={...d,chatMessages:Array.isArray(d.chatMessages)?d.chatMessages:[]};save();notify("バックアップを復元したよ");}catch(err){alert("読み込めないファイルです。CLAIRE HOMEのJSONバックアップを選んでね。");}finally{e.target.value="";}});
  $("resetBtn").addEventListener("click",()=>{if(confirm("すべてのタスク・プロジェクト・メモを削除します。続けますか？")&&confirm("この操作は取り消せません。本当に消去しますか？")){data={...structuredClone(initial),chatMessages:[]};save();renderChat();notify("初期状態に戻したよ");}});
  function online(){const on=navigator.onLine;$("connection").innerHTML=on?"<i></i> ONLINE":"<i style='background:#d9b878'></i> OFFLINE";}
  window.addEventListener("online",online);window.addEventListener("offline",online);online();render();

  // Claire chat: local history, explicit context, server-side provider credentials.
  const CHAT_CONFIG_KEY="claire-chat-config-v1";
  let chatBusy=false;
  function getChatConfig(){try{const saved=JSON.parse(localStorage.getItem(CHAT_CONFIG_KEY))||{};const clean={endpoint:saved.endpoint||""};if(saved.token)localStorage.setItem(CHAT_CONFIG_KEY,JSON.stringify(clean));return clean;}catch(e){return {endpoint:""};}}
  function saveChatConfig(config){localStorage.setItem(CHAT_CONFIG_KEY,JSON.stringify({endpoint:config.endpoint}));}
  function chatReady(){return Boolean(getChatConfig().endpoint);}
  function renderChat(){
    const root=$("chatMessages");if(!root)return;
    if(!data.chatMessages.length){root.innerHTML='<div class="chat-empty"><b>ここが、私たちの会話の場所。</b><p>下の入力欄から話しかけてね。最初に設定で安全な接続先を登録すると、AIチャットが使えるようになるよ。</p></div>';return;}
    root.innerHTML=data.chatMessages.map(m=>'<div class="chat-message '+(m.role==="user"?"user":"assistant")+'"><span class="chat-role">'+(m.role==="user"?"しょうたクン":"CLAIRE")+'</span><div class="chat-bubble">'+esc(m.content).replace(/\n/g,"<br>")+'</div><time>'+esc(new Date(m.createdAt).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}))+'</time></div>').join("");
    root.scrollTop=root.scrollHeight;
  }
  function setChatNotice(message,error=false){const n=$("chatNotice");if(n){n.textContent=message;n.classList.toggle("error",error);}}
  function initChatSettings(){
    const c=getChatConfig();if($("chatEndpoint"))$("chatEndpoint").value=c.endpoint||"";
    if($("chatConfigStatus"))$("chatConfigStatus").textContent=chatReady()?"接続先を保存済み。Cloudflare Accessでログイン後、接続テストを実行できます。":"未設定。WorkerのURLを登録してください。";
    renderChat();
  }
  $("chatForm").addEventListener("submit",async e=>{
    e.preventDefault();if(chatBusy)return;
    const text=$("chatInput").value.trim();if(!text)return;
    if(!chatReady()){setChatNotice("先に「設定」からWorkerのURLを登録してね。",true);return;}
    const config=getChatConfig();
    data.chatMessages.push({role:"user",content:text,createdAt:new Date().toISOString()});$("chatInput").value="";save();renderChat();
    chatBusy=true;$("chatSend").disabled=true;$("chatSend").textContent="送信中…";setChatNotice("クレアが考えています…");
    try{
      const history=data.chatMessages.slice(-20).map(m=>({role:m.role,content:m.content}));
      const response=await fetch(config.endpoint.replace(/\/$/,"")+"/chat",{method:"POST",credentials:"include",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({messages:history})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||"サーバーからエラーが返されました ("+response.status+")");
      if(typeof result.reply!=="string"||!result.reply.trim())throw new Error("応答が空でした。もう一度試してね。");
      data.chatMessages.push({role:"assistant",content:result.reply,createdAt:new Date().toISOString()});save();renderChat();setChatNotice("クレアから返信が届きました。");
    }catch(err){setChatNotice("送信できませんでした："+err.message+"。入力内容は履歴に残しています。",true);}
    finally{chatBusy=false;$("chatSend").disabled=false;$("chatSend").textContent="送信";}
  });
  $("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}});
  $("clearChat").addEventListener("click",()=>{if(confirm("この端末に保存されたクレアとの会話履歴をすべて削除しますか？")){data.chatMessages=[];save();renderChat();setChatNotice("会話履歴を削除しました。");}});
  $("chatConfigForm").addEventListener("submit",e=>{
    e.preventDefault();const endpoint=$("chatEndpoint").value.trim().replace(/\/$/,"");
    if(!/^https:\/\//.test(endpoint)){$("chatConfigStatus").textContent="HTTPSのWorker URLを入力してください。";return;}
    saveChatConfig({endpoint});$("chatConfigStatus").textContent="接続先をこの端末に保存しました。初回はWorkerのURLを開いてCloudflare Accessにログインしてください。";setChatNotice("接続先を保存しました。");
  });
  $("testChatConnection").addEventListener("click",async()=>{
    const c=getChatConfig();if(!c.endpoint){$("chatConfigStatus").textContent="先にWorkerのURLを保存してください。";return;}
    $("chatConfigStatus").textContent="接続を確認しています…";
    try{const r=await fetch(c.endpoint+"/health",{credentials:"include"});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.error||"HTTP "+r.status);$("chatConfigStatus").textContent="接続成功。クレアのAPIは応答しています。";}catch(err){$("chatConfigStatus").textContent="接続できませんでした："+err.message;}
  });
  initChatSettings();

  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();