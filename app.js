(() => {
  const KEY = "claire-home-mk2-v02";
  const $ = (id) => document.getElementById(id);
  const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
  const initial = {tasks:[],projects:[{id:"himawari",name:"HIMAWARI",description:"店舗運営・情報整理"},{id:"crea",name:"PROJECT CREA",description:"TF-100 / ルアー開発"},{id:"study",name:"STUDY",description:"わな猟免許の学習"},{id:"claire",name:"PROJECT CLAIRE",description:"AI秘書の構築"}],memos:[]};
  let data = load(); let filter = "all"; let toastTimer;
  function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&Array.isArray(v.tasks)&&Array.isArray(v.projects)&&Array.isArray(v.memos))return v;}catch(e){}return structuredClone(initial);}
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
  function exportData(){const blob=new Blob([JSON.stringify({schema:"claire-home-mk2",version:2,exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="claire-home-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);notify("バックアップを書き出したよ");}
  $("exportBtn").addEventListener("click",exportData);$("settingsExport").addEventListener("click",exportData);
  $("importFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const d=parsed.data||parsed;if(!Array.isArray(d.tasks)||!Array.isArray(d.projects)||!Array.isArray(d.memos))throw new Error("invalid");if(!confirm("現在のデータを読み込んだ内容で置き換えますか？"))return;data=d;save();notify("バックアップを復元したよ");}catch(err){alert("読み込めないファイルです。CLAIRE HOMEのJSONバックアップを選んでね。");}finally{e.target.value="";}});
  $("resetBtn").addEventListener("click",()=>{if(confirm("すべてのタスク・プロジェクト・メモを削除します。続けますか？")&&confirm("この操作は取り消せません。本当に消去しますか？")){data=structuredClone(initial);save();notify("初期状態に戻したよ");}});
  function online(){const on=navigator.onLine;$("connection").innerHTML=on?"<i></i> ONLINE":"<i style='background:#d9b878'></i> OFFLINE";}
  window.addEventListener("online",online);window.addEventListener("offline",online);online();render();
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();