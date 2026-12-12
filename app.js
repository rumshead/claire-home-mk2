(() => {
  const KEY = "claire-home-mk2-v03";
  const LEGACY_KEY = "claire-home-mk2-v02";
  const $ = (id) => document.getElementById(id);
  const uid = () => (crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
  const initial = {tasks:[],projects:[{id:"circulo",name:"Círculo",description:"再開に向けた事業アーカイブ・運営指標"},{id:"crea",name:"PROJECT CREA",description:"TF-100 / ルアー開発"},{id:"study",name:"STUDY",description:"わな猟免許の学習"},{id:"claire",name:"PROJECT CLAIRE",description:"AI秘書の構築"}],memos:[],memories:[],gourmetEntries:[],personalEvents:[],personalTodos:[],deletedMemoryIds:[]};
  const ROOM_PALETTE = ["#285B82","#244D43","#72527E","#8A593D","#536B82","#657343","#8A4960","#55736D","#66558A","#8A713E"];
  let data = load(); let filter = "all"; let toastTimer; let memorySuggestions = []; let activeTaskId = data.activeTaskId || null;
  function assignRoomDefaults(){(data.tasks||[]).forEach((t,i)=>{if(!t.roomColor)t.roomColor=ROOM_PALETTE[i%ROOM_PALETTE.length];if(!Array.isArray(t.chatMessages))t.chatMessages=[];if(typeof t.roomMemory!=="string")t.roomMemory="";});if(activeTaskId&&!data.tasks.some(t=>t.id===activeTaskId))activeTaskId=null;data.activeTaskId=activeTaskId;}
  assignRoomDefaults();
  function activeRoomTask(){return data.tasks.find(t=>t.id===activeTaskId)||null;}
  function activeMessages(){const t=activeRoomTask();return t?t.chatMessages:data.chatMessages;}
  function selectRoom(id){activeTaskId=id||null;data.activeTaskId=activeTaskId;save();renderChat();setChatNotice(activeRoomTask()?"「"+activeRoomTask().title+"」の部屋に切り替えました。":"共通ルームに切り替えました。");}
  function load(){
    let raw=localStorage.getItem(KEY)||localStorage.getItem(LEGACY_KEY),v=null;
    try{v=raw?JSON.parse(raw):null;}catch(e){}
    let loaded=v&&Array.isArray(v.tasks)&&Array.isArray(v.projects)&&Array.isArray(v.memos)?{...v}:structuredClone(initial);
    loaded={...loaded,memories:Array.isArray(loaded.memories)?loaded.memories:[],deletedMemoryIds:Array.isArray(loaded.deletedMemoryIds)?loaded.deletedMemoryIds:[],gourmetEntries:Array.isArray(loaded.gourmetEntries)?loaded.gourmetEntries:[],personalEvents:Array.isArray(loaded.personalEvents)?loaded.personalEvents:[],personalTodos:Array.isArray(loaded.personalTodos)?loaded.personalTodos:[],memoryContextEnabled:loaded.memoryContextEnabled===true,chatMessages:Array.isArray(loaded.chatMessages)?loaded.chatMessages:[],healthSnapshots:Array.isArray(loaded.healthSnapshots)?loaded.healthSnapshots:[],calendarEvents:Array.isArray(loaded.calendarEvents)?loaded.calendarEvents:[],calendarSync:loaded.calendarSync?{...loaded.calendarSync,connected:false}:null,briefingRuns:loaded.briefingRuns&&typeof loaded.briefingRuns==="object"?loaded.briefingRuns:{}};
    const migrationKey="claire-home-life-edition-migration-v3",backupKey="claire-home-pre-life-edition-backup-v2";
    if(!localStorage.getItem(migrationKey)){
      const oldProjects=loaded.projects.filter(p=>/himawari|ひまわり|ヒマワリ/i.test(String(p.name||"")+" "+String(p.description||"")));
      const oldIds=new Set(oldProjects.map(p=>p.id));
      const isHimawari=s=>/himawari|ひまわり|ヒマワリ/i.test(String(s||""));
      if(raw&&!localStorage.getItem(backupKey)){try{const safeBackup=JSON.parse(raw);const backupIds=new Set((safeBackup.projects||[]).filter(p=>isHimawari(String(p.name||"")+" "+String(p.description||""))).map(p=>p.id));const backupCirculoIds=new Set((safeBackup.projects||[]).filter(p=>/círculo|circulo|シルクロ/i.test(String(p.name||""))).map(p=>p.id));safeBackup.projects=(safeBackup.projects||[]).filter(p=>!backupIds.has(p.id)&&!isHimawari(p.name+" "+p.description)&&(p.source!=="todoist"||backupCirculoIds.has(p.id)));safeBackup.tasks=(safeBackup.tasks||[]).filter(t=>!backupIds.has(t.projectId)&&!isHimawari([t.title,t.description,t.notes,t.roomMemory].join(" "))&&(t.source!=="todoist"||backupCirculoIds.has(t.projectId)));safeBackup.memos=(safeBackup.memos||[]).filter(m=>!isHimawari([m.title,m.body].join(" ")));safeBackup.memories=(safeBackup.memories||[]).filter(m=>!backupIds.has(m.projectId)&&!isHimawari([m.title,m.content].join(" ")));safeBackup.calendarEvents=[];safeBackup.calendarSync=null;safeBackup.briefingRuns={};delete safeBackup.todoistSync;localStorage.setItem(backupKey,JSON.stringify(safeBackup));}catch(e){}}
      localStorage.removeItem("claire-home-pre-life-edition-backup-v1");
      const circuloIds=new Set(loaded.projects.filter(p=>/círculo|circulo|シルクロ/i.test(String(p.name||""))).map(p=>p.id));
      loaded.projects=loaded.projects.filter(p=>!oldIds.has(p.id)&&!isHimawari(p.name+" "+p.description)&&(p.source!=="todoist"||circuloIds.has(p.id)));
      loaded.tasks=loaded.tasks.filter(t=>!oldIds.has(t.projectId)&&!isHimawari([t.title,t.description,t.notes,t.roomMemory].join(" "))&&(t.source!=="todoist"||circuloIds.has(t.projectId)));
      loaded.memos=loaded.memos.filter(m=>!isHimawari([m.title,m.body].join(" ")));
      loaded.memories=loaded.memories.filter(m=>!oldIds.has(m.projectId)&&!isHimawari([m.title,m.content].join(" ")));
      loaded.calendarEvents=[];loaded.calendarSync=null;loaded.briefingRuns={};delete loaded.todoistSync;localStorage.removeItem("claire-google-calendar-client-v1");
      loaded.activeTaskId=null;
      try{localStorage.setItem(migrationKey,"done");}catch(e){}
    }
    if(!loaded.projects.some(p=>/círculo|circulo|シルクロ/i.test(String(p.name||"")))){
      loaded.projects.unshift({id:"circulo",name:"Círculo",description:"再開に向けた事業アーカイブ・運営指標"});
    }
    return loaded;
  }
  function save(){localStorage.setItem(KEY,JSON.stringify(data));render();}
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function notify(s){const t=$("toast");t.textContent=s;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2300);}
  function dateLabel(){return new Intl.DateTimeFormat("ja-JP",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(new Date());}

  const CALENDAR_CLIENT_KEY="claire-google-calendar-client-v1";let googleAccessToken="",googleTokenExpiresAt=0,briefingRefreshBusy=false;
  function localDateKey(d=new Date()){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function localDateTime(d){const o=-d.getTimezoneOffset();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19)+(o>=0?"+":"-")+String(Math.floor(Math.abs(o)/60)).padStart(2,"0")+":"+String(Math.abs(o)%60).padStart(2,"0");}
  function eventStart(e){return e.start?.dateTime||e.start?.date||"";}function eventDateKey(e){return eventStart(e).slice(0,10);}function eventTime(e){return e.start?.dateTime?new Date(e.start.dateTime).toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"}):"終日";}
  function renderCalendarEvents(){const ev=(data.calendarEvents||[]).slice().sort((x,y)=>eventStart(x).localeCompare(eventStart(y))),today=localDateKey(),te=ev.filter(e=>eventDateKey(e)===today),tr=$("topicScheduleList"),wr=$("weekScheduleList");if(tr)tr.innerHTML=te.map(e=>`<div class="topic-event"><time>${esc(eventTime(e))}</time><div><b>${esc(e.summary||"予定")}</b>${e.location?`<small>${esc(e.location)}</small>`:""}</div></div>`).join("");if($("topicScheduleEmpty"))$("topicScheduleEmpty").hidden=te.length>0;if(wr){const groups=new Map();ev.forEach(e=>{const k=eventDateKey(e);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);});wr.innerHTML=[...groups.entries()].map(([day,items])=>`<section class="week-day"><h4>${esc(new Intl.DateTimeFormat("ja-JP",{month:"numeric",day:"numeric",weekday:"short"}).format(new Date(day+"T12:00:00")))}</h4>${items.map(e=>`<div class="topic-event"><time>${esc(eventTime(e))}</time><div><b>${esc(e.summary||"予定")}</b>${e.location?`<small>${esc(e.location)}</small>`:""}</div></div>`).join("")}</section>`).join("");}if($("weekScheduleEmpty"))$("weekScheduleEmpty").hidden=ev.length>0;if($("calendarFetchedAt"))$("calendarFetchedAt").textContent=data.calendarSync?.fetchedAt?"更新 "+new Date(data.calendarSync.fetchedAt).toLocaleString("ja-JP"):"未取得";if($("calendarConnectionTitle"))$("calendarConnectionTitle").textContent=data.calendarSync?.connected?"Googleカレンダー接続中":data.calendarSync?.fetchedAt?"前回取得済み・再接続で更新":"Googleカレンダー未接続";if($("calendarConnectionPill")){$("calendarConnectionPill").innerHTML=data.calendarSync?.connected?"<i></i> CONNECTED":data.calendarSync?.fetchedAt?"<i></i> CACHED DATA":"<i></i> NOT CONNECTED";$("calendarConnectionPill").classList.toggle("connected",Boolean(data.calendarSync?.connected));}}
  function renderTopics(){const d=new Date();if($("briefingDate"))$("briefingDate").textContent=new Intl.DateTimeFormat("ja-JP",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(d);if($("briefingGreeting"))$("briefingGreeting").textContent=d.getHours()<11?"おはよう、しょうたクン。":d.getHours()<18?"こんにちは、しょうたクン。":"おかえりなさい、しょうたクン。";if($("briefingLead"))$("briefingLead").textContent="ここは、仕事の管理ではなく、毎日の暮らしと好きなことを大切にする場所。";if($("claireDeskNote"))$("claireDeskNote").textContent="今日もお疲れさま。健康の記録も、美味しいものとの出会いも、少しずつここに残していこうね。";renderHealth();renderGourmet();renderPersonalLife();}
  function renderHealth(){const root=$("healthMetrics"),commute=$("healthCommute");if(!root||!commute)return;const s=(data.healthSnapshots||[]).find(x=>x.date===localDateKey())||(data.healthSnapshots||[]).slice().sort((x,y)=>String(y.date).localeCompare(String(x.date)))[0];if(!s){root.innerHTML='<p class="muted">まだヘルスケアデータがありません。</p>';commute.innerHTML='<p class="empty">Syntropyから今日の健康データを取り込めます。</p>';return;}const metrics=[["歩数",s.steps!=null?Number(s.steps).toLocaleString("ja-JP")+" 歩":"—"],["歩行距離",s.walkingDistanceKm!=null?Number(s.walkingDistanceKm).toFixed(1)+" km":"—"],["自転車",s.cyclingDistanceKm!=null?Number(s.cyclingDistanceKm).toFixed(1)+" km":"—"],["睡眠",s.sleepHours!=null?Number(s.sleepHours).toFixed(1)+" 時間":"—"],["活動エネルギー",s.activeEnergyKcal!=null?Math.round(s.activeEnergyKcal)+" kcal":"—"],["心拍数",s.heartRateBpm!=null?Math.round(s.heartRateBpm)+" bpm":"—"],["安静時心拍",s.restingHeartRateBpm!=null?Math.round(s.restingHeartRateBpm)+" bpm":"—"],["血中酸素",s.bloodOxygenPercent!=null?Number(s.bloodOxygenPercent).toFixed(1)+"%":"—"],["体重",s.weightKg!=null?Number(s.weightKg).toFixed(1)+" kg":"—"]];root.innerHTML=metrics.map(([l,v])=>`<div class="health-metric"><small>${l}</small><b>${v}</b></div>`).join("");const trips=Array.isArray(s.commute)?s.commute:[],workouts=(data.healthSnapshots||[]).flatMap(day=>(Array.isArray(day.workouts)?day.workouts:[]).map(w=>({...w,_workoutDate:day.date}))).sort((a,b)=>String(b.startTime||b._workoutDate||"").localeCompare(String(a.startTime||a._workoutDate||""))).slice(0,7);const tripHtml=trips.length?trips.map(t=>`<div class="commute-item"><b>${esc(t.label||({walking:"徒歩",cycling:"自転車",driving:"車"}[t.mode]||"移動"))}</b><span>${t.origin||t.destination?esc(t.origin||"")+" → "+esc(t.destination||"")+" · ":""}${t.distanceKm!=null?Number(t.distanceKm).toFixed(1)+" km":"距離未取得"}${t.durationMinutes!=null?" · "+Math.round(t.durationMinutes)+"分":""}${t.routeSummary?" · "+esc(t.routeSummary):""}</span></div>`).join(""):"";const workoutHtml=workouts.length?`<div class="workout-log"><h4>APPLE FITNESS / ワークアウト履歴</h4>${workouts.map(w=>`<div class="workout-item"><div><b>${esc(w.name||w.type||"ワークアウト")}</b><small>${esc(w.startTime||"")}${w.source?" · "+esc(w.source):""}</small></div><span>${w.distanceKm!=null?Number(w.distanceKm).toFixed(2)+" km":"距離 —"}${w.durationMinutes!=null?" · "+Math.round(w.durationMinutes)+"分":""}${w.activeEnergyKcal!=null?" · "+Math.round(w.activeEnergyKcal)+" kcal":""}${w.routeSummary?"<small>"+esc(w.routeSummary)+"</small>":""}</span></div>`).join("")}</div>`:"";commute.innerHTML=(tripHtml||workoutHtml)?tripHtml+workoutHtml:'<p class="muted">通勤・ワークアウト履歴はまだありません。ショートカット側で取得できる項目を含めて取り込めます。</p>';const week=(data.healthSnapshots||[]).filter(x=>x.date<=localDateKey()&&x.date>=localDateKey(new Date(Date.now()-6*86400000)));const avg=k=>{const vals=week.map(x=>Number(x[k])).filter(Number.isFinite);return vals.length?vals.reduce((x,y)=>x+y,0)/vals.length:null;};const trend=$("healthTrend");if(trend){const st=avg("steps"),sl=avg("sleepHours"),cy=avg("cyclingDistanceKm");trend.innerHTML=`<span>直近7日平均</span><b>${st===null?"歩数 —":"歩数 "+Math.round(st).toLocaleString("ja-JP")}</b><b>${sl===null?"睡眠 —":"睡眠 "+sl.toFixed(1)+"h"}</b><b>${cy===null?"自転車 —":"自転車 "+cy.toFixed(1)+"km"}</b>`;} $("healthSourceStatus").textContent="最終取り込み "+new Date(s.updatedAt||s.date).toLocaleString("ja-JP");}
  function getCalendarClientId(){return localStorage.getItem(CALENDAR_CLIENT_KEY)||"";}
  function loadGoogleIdentity(){return new Promise((resolve,reject)=>{if(window.google?.accounts?.oauth2){resolve();return;}let s=document.querySelector('script[data-google-identity]');if(!s){s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;s.defer=true;s.dataset.googleIdentity="true";document.head.appendChild(s);}s.addEventListener("load",resolve,{once:true});s.addEventListener("error",()=>reject(new Error("Google認証ライブラリを読み込めませんでした。")),{once:true});});}
  async function requestGoogleToken(){const id=getCalendarClientId();if(!id)throw Error("先にGoogle OAuthクライアントIDを保存してください。");await loadGoogleIdentity();return new Promise((resolve,reject)=>{const client=google.accounts.oauth2.initTokenClient({client_id:id,scope:"https://www.googleapis.com/auth/calendar.readonly",callback:r=>{if(r.error){reject(Error(r.error_description||r.error));return;}googleAccessToken=r.access_token;googleTokenExpiresAt=Date.now()+(Number(r.expires_in)||3600)*1000;resolve(googleAccessToken);},error_callback:e=>reject(Error(e.message||"Google認証に失敗しました。"))});client.requestAccessToken({prompt:""});});}
  async function fetchGoogleCalendar(token){const now=new Date(),end=new Date(now);end.setDate(end.getDate()+7);const q=new URLSearchParams({timeMin:localDateTime(new Date(now.getFullYear(),now.getMonth(),now.getDate())),timeMax:localDateTime(end),singleEvents:"true",orderBy:"startTime",maxResults:"100"});const res=await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?"+q,{headers:{Authorization:"Bearer "+token}}),body=await res.json().catch(()=>({}));if(!res.ok)throw Error(body.error?.message||"Google Calendar API error "+res.status);data.calendarEvents=(body.items||[]).filter(e=>e.status!=="cancelled").map(e=>({id:e.id,summary:e.summary||"予定",location:e.location||"",start:e.start||{},end:e.end||{},htmlLink:e.htmlLink||""}));data.calendarSync={connected:true,fetchedAt:new Date().toISOString(),eventCount:data.calendarEvents.length};save();$("calendarSyncStatus").textContent="Googleカレンダーを更新しました。予定は読み取り専用で取得しています。";}
  async function connectGoogleCalendar(){const b=$("connectGoogleCalendar"),s=$("calendarSyncStatus");b.disabled=true;b.textContent="接続中…";try{const token=googleAccessToken&&googleTokenExpiresAt>Date.now()+60000?googleAccessToken:await requestGoogleToken();await fetchGoogleCalendar(token);notify("Googleカレンダーを更新したよ");}catch(e){s.textContent="接続できませんでした："+e.message;if(e.message.includes("401")){googleAccessToken="";googleTokenExpiresAt=0;}}finally{b.disabled=false;b.textContent="Googleカレンダーに接続・更新";}}
  function initCalendarSettings(){const input=$("calendarClientId");if(input)input.value=getCalendarClientId();if($("calendarSyncStatus")&&data.calendarSync?.fetchedAt)$("calendarSyncStatus").textContent="最終取得："+new Date(data.calendarSync.fetchedAt).toLocaleString("ja-JP")+"。必要に応じて再接続してください。";}

  function appleDateKey(v){const m=String(v||"").match(/^(\\d{4})-(\\d{2})-(\\d{2})/);return m?m[1]+"-"+m[2]+"-"+m[3]:localDateKey();}
  function appleDateIso(v){return String(v||"").replace(/ ([+-]\\d{2})(\\d{2})$/, "$1:$2").replace(" ","T");}
  function appleWorkoutType(v){const raw=String(v||"").replace(/^HKWorkoutActivityType/,"");const names={Running:"ランニング",Walking:"ウォーキング",Cycling:"サイクリング",Hiking:"ハイキング",Swimming:"水泳",TraditionalStrengthTraining:"筋力トレーニング",FunctionalStrengthTraining:"筋力トレーニング",Yoga:"ヨガ",Elliptical:"エリプティカル",Rowing:"ローイング",HighIntensityIntervalTraining:"HIIT",Dance:"ダンス"};return names[raw]||raw||"ワークアウト";}
  function appleDistanceKm(v,u){const n=Number(v);if(!Number.isFinite(n)||n<0)return null;u=String(u||"").toLowerCase();return u==="m"||u==="meter"||u==="meters"?n/1000:u==="mi"||u==="mile"||u==="miles"?n*1.609344:n;}
  function parseAppleWorkout(xml){const doc=new DOMParser().parseFromString(xml,"application/xml");if(doc.querySelector("parsererror"))return null;const el=doc.documentElement;if(!el||el.tagName!=="Workout")return null;const a=k=>el.getAttribute(k)||"",start=a("startDate"),duration=Number(a("duration"));let distance=appleDistanceKm(a("totalDistance"),a("totalDistanceUnit")),energy=Number(a("totalEnergyBurned"));if(!Number.isFinite(energy)||energy<0)energy=null;for(const st of el.querySelectorAll("WorkoutStatistics")){const type=st.getAttribute("type")||"",sum=Number(st.getAttribute("sum")),unit=st.getAttribute("unit")||"";if(type.includes("Distance")&&Number.isFinite(sum)&&sum>=0)distance=appleDistanceKm(sum,unit);if(type.includes("ActiveEnergyBurned")&&Number.isFinite(sum)&&sum>=0)energy=sum;}return {date:appleDateKey(start),type:appleWorkoutType(a("workoutActivityType")),name:appleWorkoutType(a("workoutActivityType")),startTime:appleDateIso(start),distanceKm:distance,durationMinutes:Number.isFinite(duration)&&duration>=0?duration:null,activeEnergyKcal:energy,routeSummary:el.querySelector("WorkoutRoute FileReference")?"GPSルートファイルあり（GPX表示は未対応）":"",source:a("sourceName")||"Apple Fitness / Health"};}
  async function importAppleHealthXml(file){let buffer="",inside=false,block="",count=0;const grouped=new Map();const add=xml=>{const w=parseAppleWorkout(xml);if(w){if(!grouped.has(w.date))grouped.set(w.date,[]);grouped.get(w.date).push(w);count++;}};const consume=chunk=>{buffer+=chunk;while(true){if(!inside){const at=buffer.indexOf("<Workout ");if(at<0){buffer=buffer.slice(-100);break;}buffer=buffer.slice(at);const end=buffer.indexOf(">");if(end<0)break;block=buffer.slice(0,end+1);buffer=buffer.slice(end+1);if(block.endsWith("/>")){add(block);block="";continue;}inside=true;}else{const at=buffer.indexOf("</Workout>");if(at<0){block+=buffer;buffer="";break;}block+=buffer.slice(0,at+10);buffer=buffer.slice(at+10);add(block);block="";inside=false;}}};if(file.stream){const reader=file.stream().getReader(),decoder=new TextDecoder();while(true){const r=await reader.read();if(r.done)break;consume(decoder.decode(r.value,{stream:true}));}consume(decoder.decode());}else consume(await file.text());if(inside&&block)add(block);if(!count)throw Error("XML内にワークアウトがありません。ヘルスケアの書き出しZIP内にあるexport.xmlを選んでください。");const existing=Array.isArray(data.healthSnapshots)?data.healthSnapshots:[];for(const [date,workouts] of grouped){const old=existing.find(x=>x.date===date)||{},map=new Map((old.workouts||[]).map(w=>[w.startTime+"|"+w.type,w]));workouts.forEach(w=>map.set(w.startTime+"|"+w.type,w));const snap={...old,date,workouts:[...map.values()].slice(0,100),updatedAt:new Date().toISOString(),source:"Apple Fitness / Apple Health XML"};const i=existing.findIndex(x=>x.date===date);if(i>=0)existing[i]=snap;else existing.push(snap);}data.healthSnapshots=existing.sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,365);save();if(localStorage.getItem(HEALTH_CLOUD_ENABLED_KEY)==="true"){try{await pushHealthSnapshotsToCloud([...grouped.keys()].map(date=>data.healthSnapshots.find(x=>x.date===date)).filter(Boolean),true);}catch(error){setHealthCloudStatus("端末には保存済み。クラウド同期は未完了："+error.message,false);}}notify(count+"件のワークアウトを読み込んだよ");}

    async function importHealthJsonPayload(p){const s=p.data||p,date=String(s.date||localDateKey());if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error("日付はYYYY-MM-DD形式で指定してください。");const num=v=>v===undefined||v===null||v===""?null:Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;const workouts=Array.isArray(s.workouts)?s.workouts.slice(0,20).map(w=>({type:String(w.type||"").slice(0,40),name:String(w.name||"").slice(0,80),startTime:String(w.startTime||w.startDate||"").slice(0,40),distanceKm:num(w.distanceKm),durationMinutes:num(w.durationMinutes),activeEnergyKcal:num(w.activeEnergyKcal),routeSummary:String(w.routeSummary||"").slice(0,200),source:String(w.source||"Apple Health / Shortcuts").slice(0,40)})):[];const snap={date,steps:num(s.steps),walkingDistanceKm:num(s.walkingDistanceKm),cyclingDistanceKm:num(s.cyclingDistanceKm),sleepHours:num(s.sleepHours),activeEnergyKcal:num(s.activeEnergyKcal),heartRateBpm:num(s.heartRateBpm),restingHeartRateBpm:num(s.restingHeartRateBpm),bloodOxygenPercent:num(s.bloodOxygenPercent),weightKg:num(s.weightKg),commute:Array.isArray(s.commute)?s.commute.slice(0,10).map(t=>({mode:String(t.mode||"other").slice(0,20),label:String(t.label||"").slice(0,80),origin:String(t.origin||"").slice(0,80),destination:String(t.destination||"").slice(0,80),routeSummary:String(t.routeSummary||"").slice(0,160),distanceKm:num(t.distanceKm),durationMinutes:num(t.durationMinutes)})):[],workouts,updatedAt:new Date().toISOString(),source:"Apple Health / Shortcuts"};if(![snap.steps,snap.walkingDistanceKm,snap.cyclingDistanceKm,snap.sleepHours,snap.activeEnergyKcal,snap.heartRateBpm,snap.restingHeartRateBpm,snap.bloodOxygenPercent,snap.weightKg].some(v=>v!==null)&&!snap.commute.length&&!snap.workouts.length)throw Error("読み込める健康・移動・ワークアウトデータがありません。");data.healthSnapshots=Array.isArray(data.healthSnapshots)?data.healthSnapshots:[];const i=data.healthSnapshots.findIndex(x=>x.date===date),old=i>=0?data.healthSnapshots[i]:{};const merged=new Map((old.workouts||[]).map(w=>[(w.startTime||"")+"|"+(w.type||""),w]));workouts.forEach(w=>merged.set((w.startTime||"")+"|"+(w.type||""),w));const combined={...old,...Object.fromEntries(["steps","walkingDistanceKm","cyclingDistanceKm","sleepHours","activeEnergyKcal","heartRateBpm","restingHeartRateBpm","bloodOxygenPercent","weightKg"].map(k=>[k,snap[k]!==null?snap[k]:(old[k]??null)])),date,commute:snap.commute.length?snap.commute:(old.commute||[]),workouts:[...merged.values()].slice(-100),updatedAt:snap.updatedAt,source:"Apple Health / Shortcuts"};if(i>=0)data.healthSnapshots[i]=combined;else data.healthSnapshots.push(combined);data.healthSnapshots.sort((x,y)=>String(y.date).localeCompare(String(x.date)));data.healthSnapshots=data.healthSnapshots.slice(0,365);save();if(localStorage.getItem(HEALTH_CLOUD_ENABLED_KEY)==="true"){try{await pushHealthSnapshotsToCloud([combined],true);}catch(error){setHealthCloudStatus("端末には保存済み。クラウド同期は未完了："+error.message,false);}}notify(workouts.length?"ワークアウトを"+workouts.length+"件追加・更新したよ":"ヘルスケア情報を端末内に保存したよ");}
    async function importHealthJsonFile(file){await importHealthJsonPayload(JSON.parse(await file.text()));}
    async function consumeHealthShortcutHandoff(){const hash=location.hash,key=hash.startsWith("#health-sync=")?"health-sync":hash.startsWith("#health-workout=")?"health-workout":"";if(!key)return;const raw=new URLSearchParams(hash.slice(1)).get(key);history.replaceState(null,"",location.pathname+location.search);if(!raw)return;if(raw.length>16000)throw Error("受け渡しデータが大きすぎます。");const payload=JSON.parse(raw);if(!payload||typeof payload!=="object"||Array.isArray(payload))throw Error("ヘルスケアの受け渡し形式が正しくありません。");if(key==="health-workout"&&(!Array.isArray(payload.workouts)||payload.workouts.length>5))throw Error("ワークアウトの受け渡し形式が正しくありません。");if(key==="health-sync"&&Array.isArray(payload.workouts)&&payload.workouts.length>20)throw Error("ワークアウトは20件以内にしてください。");await importHealthJsonPayload(payload);}
  async function runScheduledBriefingRefresh(){if(briefingRefreshBusy)return;const now=new Date(),hour=now.getHours();if(hour<7)return;const slot=hour>=15?"afternoon":"morning",date=localDateKey();if(data.briefingRuns?.[slot]?.date===date){renderTopics();return;}briefingRefreshBusy=true;try{$("briefingRefreshStatus").textContent=(slot==="morning"?"朝":"午後")+"の情報を更新しています…";let synced=false;if(getChatConfig().endpoint&&getAuthToken()){try{await syncTodoist({silent:true});synced=true;}catch(e){}}data.briefingRuns=data.briefingRuns||{};data.briefingRuns[slot]={date,at:new Date().toISOString(),todoistUpdated:synced,calendarUpdated:Boolean(data.calendarSync?.connected&&data.calendarSync?.fetchedAt&&new Date(data.calendarSync.fetchedAt).toDateString()===now.toDateString())};save();$("briefingRefreshStatus").textContent=(slot==="morning"?"朝":"午後")+"の情報を整理しました"+(synced?" · Todoist同期済み":" · 保存済みタスクを使用")+(data.calendarSync?.fetchedAt&&!data.calendarSync?.connected?" · Googleカレンダーは再接続待ち":"");}finally{briefingRefreshBusy=false;}}
  function taskProgress(t){const steps=Array.isArray(t.steps)?t.steps:[];return t.done?100:steps.length?Math.round(steps.filter(s=>s.done).length/steps.length*100):Math.max(0,Math.min(100,Number(t.progress)||0));}
  function taskMarkup(t){const progress=taskProgress(t);const priority=t.priority===1?{icon:"🔴",label:"最優先"}:t.priority===3?{icon:"⚪",label:"低"}:{icon:"🟡",label:"通常"};const state=t.done?"完了":progress===0?"未着手":"進行中";const project=data.projects.find(p=>p.id===t.projectId);return `<li class="task-item task-card ${t.done?"done":""}"><div class="task-card-top"><span class="task-priority" aria-label="重要度 ${priority.label}">${priority.icon} ${priority.label}</span><span class="task-state">${state}</span></div><button class="task-open" data-open-task="${t.id}"><span class="task-name">${esc(t.title)}</span>${project?`<span class="task-project">${esc(project.name)}</span>`:""}<span class="task-progress-line"><span class="progress-track"><i style="width:${progress}%"></i></span><b>${progress}%</b></span><span class="task-meta">${t.nextAction? "次："+esc(t.nextAction):t.dueDate?"期限："+esc(t.dueDate):"タップして進捗・次の作業を設定"}</span></button><div class="task-card-bottom"><label class="task-done-toggle"><input type="checkbox" data-toggle="${t.id}" ${t.done?"checked":""}> 完了</label>${t.dueDate?`<span class="task-due">期限 ${esc(t.dueDate)}</span>`:""}<button class="delete-btn" data-delete-task="${t.id}" aria-label="削除">×</button></div></li>`;}
  function projectStats(p){const ts=data.tasks.filter(t=>t.projectId===p.id);return {total:ts.length,done:ts.filter(t=>t.done).length,percent:ts.length?Math.round(ts.reduce((sum,t)=>sum+taskProgress(t),0)/ts.length):0};}
  function projectMarkup(p){const s=projectStats(p);return `<div class="project-card"><button class="project-open" data-open-project="${p.id}"><b>${esc(p.name)}</b><small>${esc(p.description||"プロジェクト")}</small><span class="progress-track"><i style="width:${s.percent}%"></i></span><small>${s.done}/${s.total} タスク完了 · ${s.percent}%</small></button><button class="delete-btn" data-delete-project="${p.id}" aria-label="削除">×</button></div>`;}
  function renderGourmet(){
    const root=$("gourmetList");if(!root)return;
    const query=($("gourmetSearch")?.value||"").trim().toLowerCase(),genre=$("gourmetGenreFilter")?.value||"";
    const entries=(data.gourmetEntries||[]).slice().sort((a,b)=>String(b.visitedAt||b.createdAt||"").localeCompare(String(a.visitedAt||a.createdAt||"")));
    const filtered=entries.filter(e=>(!genre||e.genre===genre)&&(!query||[e.name,e.area,e.genre,e.dishes,e.drinks,e.wine,e.notes].join(" ").toLowerCase().includes(query)));
    root.innerHTML=filtered.map(e=>`<article class="gourmet-card">${e.photo?`<img class="gourmet-photo" src="${e.photo}" alt="${esc(e.name)}の写真" loading="lazy">`:""}<div class="gourmet-card-body"><div class="gourmet-card-top"><span class="gourmet-tag">${esc(e.genre||"ジャンル未設定")}</span><span class="gourmet-rating">${"★".repeat(Math.max(0,Math.min(5,Number(e.rating)||0)))}<span>${"☆".repeat(5-Math.max(0,Math.min(5,Number(e.rating)||0)))}</span></span></div><h3>${esc(e.name)}</h3><p class="gourmet-meta">${esc(e.area||"場所未設定")} · ${e.visitedAt?esc(e.visitedAt):"訪問日未設定"} · ${e.price?Number(e.price).toLocaleString("ja-JP")+"円":"予算未設定"}</p>${e.dishes?`<p><b>料理</b> ${esc(e.dishes)}</p>`:""}${e.drinks?`<p><b>ドリンク</b> ${esc(e.drinks)}</p>`:""}${e.wine?`<p><b>ワイン</b> ${esc(e.wine)}</p>`:""}${e.notes?`<p class="gourmet-notes">${esc(e.notes)}</p>`:""}<div class="gourmet-card-bottom"><span>${e.revisit?"♥ また行きたい":"訪問記録"}</span><button class="text-btn" data-delete-gourmet="${e.id}">削除</button></div></div></article>`).join("");
    if($("gourmetEmpty"))$("gourmetEmpty").hidden=filtered.length>0;
    if($("gourmetCount"))$("gourmetCount").textContent=entries.length+"件の記録";
    const recent=$("homeRecentGourmet");if(recent)recent.innerHTML=entries.slice(0,3).map(e=>`<div class="home-gourmet-row">${e.photo?`<img src="${e.photo}" alt="" loading="lazy">`:"<span class='home-gourmet-placeholder'>餐</span>"}<div><b>${esc(e.name)}</b><small>${esc(e.area||"")} · ${esc(e.visitedAt||"")}</small></div><span>${"★".repeat(Math.max(0,Math.min(5,Number(e.rating)||0)))}</span></div>`).join("")||'<p class="empty">最初のお店を記録してみよう。</p>';
  }
  function compressGourmetPhoto(file){return new Promise((resolve,reject)=>{if(!file)return resolve("");if(!file.type.startsWith("image/"))return reject(new Error("画像ファイルを選んでください。"));const reader=new FileReader();reader.onerror=()=>reject(new Error("画像を読み込めませんでした。"));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error("画像を開けませんでした。"));img.onload=()=>{const scale=Math.min(1,1200/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",0.78));};img.src=reader.result;};reader.readAsDataURL(file);});}
  $("gourmetForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,photoFile=$("gourmetPhoto").files?.[0];try{const photo=photoFile?await compressGourmetPhoto(photoFile):"";const entry={id:uid(),name:$("gourmetName").value.trim(),visitedAt:$("gourmetDate").value,area:$("gourmetArea").value.trim(),genre:$("gourmetGenre").value,price:Number($("gourmetPrice").value)||0,rating:Number($("gourmetRating").value)||0,dishes:$("gourmetDishes").value.trim(),drinks:$("gourmetDrinks").value.trim(),wine:$("gourmetWine").value.trim(),notes:$("gourmetNotes").value.trim(),revisit:$("gourmetRevisit").checked,photo,createdAt:new Date().toISOString()};if(!entry.name)return;data.gourmetEntries.unshift(entry);save();f.reset();$("gourmetDate").value=localDateKey();notify("グルメログに保存したよ");}catch(err){alert(err.message||"写真を保存できませんでした。");}});
  $("gourmetSearch").addEventListener("input",renderGourmet);$("gourmetGenreFilter").addEventListener("change",renderGourmet);
  function render(){
    const taskOrder=(x,y)=>(x.priority||2)-(y.priority||2)||(x.dueDate||"9999-12-31").localeCompare(y.dueDate||"9999-12-31")||String(y.updatedAt||y.createdAt||"").localeCompare(String(x.updatedAt||x.createdAt||""));
    $("taskList").innerHTML=data.tasks.filter(t=>filter==="all"||(filter==="open"?!t.done:t.done)).sort(taskOrder).map(taskMarkup).join("");$("taskEmpty").hidden=$("taskList").children.length>0;
    $("projectList").innerHTML=data.projects.map(projectMarkup).join("");$("projectEmpty").hidden=data.projects.length>0;
    $("memoList").innerHTML=data.memos.slice().reverse().map(m=>`<article class="memo-card"><button class="delete-btn" data-delete-memo="${m.id}" aria-label="削除">×</button><h4>${esc(m.title)}</h4><p>${esc(m.body)}</p><small>${esc(m.date)}</small></article>`).join("");$("memoEmpty").hidden=data.memos.length>0;
    const ml=$("memoryList");const memoryCount=$("localMemoryCount");if(memoryCount)memoryCount.textContent=(data.memories||[]).length+"件";if(ml){ml.innerHTML=(data.memories||[]).slice().sort((x,y)=>Number(y.importance||3)-Number(x.importance||3)||String(y.updatedAt||"").localeCompare(String(x.updatedAt||""))).map(m=>{const p=data.projects.find(p=>p.id===m.projectId);return `<article class="memo-card structured-memory"><div class="memory-card-actions"><span class="memory-tag">${esc(({profile:"プロフィール",project:"プロジェクト",preference:"好み・方針",workflow:"作業手順"})[m.category]||"その他")}</span><button class="text-btn" data-memory-confirm="${m.id}">${m.confirmed?"確認済み":"未確認・確認する"}</button><button class="text-btn" data-memory-edit="${m.id}">編集</button><button class="delete-btn" data-memory-delete="${m.id}" aria-label="削除">×</button></div><h4>${esc(m.title)}</h4><p>${esc(m.content)}</p><small>重要度 ${Number(m.importance)||3}/5${p?" · "+esc(p.name):""} · ${m.confirmed?"確認済み":"未確認"}</small></article>`;}).join("");$("memoryEmpty").hidden=(data.memories||[]).length>0;}
    const mt=$("memoryContextEnabled");if(mt)mt.checked=data.memoryContextEnabled!==false;
    const mp=$("memoryProject");if(mp){const current=mp.value;mp.innerHTML='<option value="">プロジェクト共通</option>'+data.projects.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");mp.value=current;}
    document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===filter));renderRoomSelector();renderTopics();renderCalendarEvents();renderGourmet();renderPersonalLife();
  }
  function addTask(value,priority=2,projectId=null){const title=value.trim();if(!title)return;const color=ROOM_PALETTE[Math.floor(Math.random()*ROOM_PALETTE.length)];const task={id:uid(),title,priority:Number(priority),projectId,description:"",notes:"",roomMemory:"",roomColor:color,chatMessages:[],steps:[],progress:0,nextAction:"",done:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};data.tasks.unshift(task);activeTaskId=task.id;data.activeTaskId=activeTaskId;save();notify("専用の部屋を作成したよ");}
  $("taskForm").addEventListener("submit",e=>{e.preventDefault();addTask($("taskInput").value,$("taskPriority").value);$("taskInput").value="";});
  $("topicQuickTaskForm").addEventListener("submit",e=>{e.preventDefault();addTask($("topicQuickTaskInput").value);$("topicQuickTaskInput").value="";});
  function renderPersonalLife(){
    const events=(data.personalEvents||[]).slice().sort((a,b)=>(a.date+"T"+(a.time||"23:59")).localeCompare(b.date+"T"+(b.time||"23:59")));
    const upcoming=events.filter(e=>e.date>=localDateKey());
    const er=$("personalEventList");if(er)er.innerHTML=upcoming.map(e=>`<article class="personal-row"><div><time>${esc(e.date)} ${esc(e.time||"終日")}</time><b>${esc(e.title)}</b><small>${esc(e.kind||"")} ${e.note?"· "+esc(e.note):""}</small></div><button class="delete-btn" data-delete-personal-event="${e.id}" aria-label="予定を削除">×</button></article>`).join("");
    if($("personalEventEmpty"))$("personalEventEmpty").hidden=upcoming.length>0;
    const mode=window.personalTodoFilter||"open",todos=(data.personalTodos||[]).slice().sort((a,b)=>(a.done-b.done)||String(a.dueDate||"9999-12-31").localeCompare(String(b.dueDate||"9999-12-31"))||String(b.createdAt).localeCompare(String(a.createdAt))).filter(t=>mode==="all"||(mode==="done"?t.done:!t.done));
    const tr=$("personalTodoList");if(tr)tr.innerHTML=todos.map(t=>`<article class="personal-row todo-row ${t.done?"done":""}"><label><input type="checkbox" data-personal-done="${t.id}" ${t.done?"checked":""}><span><b>${esc(t.title)}</b><small>${t.dueDate?"期限 "+esc(t.dueDate):"期限なし"}</small></span></label><button class="delete-btn" data-delete-personal-todo="${t.id}" aria-label="ToDoを削除">×</button></article>`).join("");
    if($("personalTodoEmpty"))$("personalTodoEmpty").hidden=todos.length>0;
    document.querySelectorAll("[data-personal-filter]").forEach(b=>b.classList.toggle("active",b.dataset.personalFilter===mode));
  }
  $("personalEventForm")?.addEventListener("submit",e=>{e.preventDefault();data.personalEvents.push({id:uid(),title:$("personalEventTitle").value.trim(),date:$("personalEventDate").value,time:$("personalEventTime").value,kind:$("personalEventKind").value,note:$("personalEventNote").value.trim(),createdAt:new Date().toISOString()});e.currentTarget.reset();$("personalEventDate").value=localDateKey();save();notify("予定を保存したよ");});
  $("personalTodoForm")?.addEventListener("submit",e=>{e.preventDefault();data.personalTodos.unshift({id:uid(),title:$("personalTodoTitle").value.trim(),dueDate:$("personalTodoDue").value,done:false,createdAt:new Date().toISOString()});e.currentTarget.reset();save();notify("ToDoを追加したよ");});
  document.addEventListener("change",e=>{const c=e.target.closest("[data-personal-done]");if(c){const t=data.personalTodos.find(x=>x.id===c.dataset.personalDone);if(t){t.done=c.checked;save();}}});
  document.addEventListener("click",e=>{const f=e.target.closest("[data-personal-filter]");if(f){window.personalTodoFilter=f.dataset.personalFilter;renderPersonalLife();return;}const de=e.target.closest("[data-delete-personal-event]");if(de){data.personalEvents=data.personalEvents.filter(x=>x.id!==de.dataset.deletePersonalEvent);save();return;}const dt=e.target.closest("[data-delete-personal-todo]");if(dt){data.personalTodos=data.personalTodos.filter(x=>x.id!==dt.dataset.deletePersonalTodo);save();return;}});
  $("personalEventDate")&&($("personalEventDate").value=localDateKey());
  $("healthImportFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.name.toLowerCase().endsWith(".xml"))await importAppleHealthXml(file);else await importHealthJsonFile(file);}catch(error){alert("ヘルスケアデータを読み込めませんでした："+error.message);}finally{e.target.value="";}});
  $("projectForm").addEventListener("submit",e=>{e.preventDefault();const name=$("projectInput").value.trim();if(!name)return;data.projects.push({id:uid(),name,description:"新規プロジェクト"});$("projectInput").value="";save();notify("プロジェクトを作成したよ");});
  $("memoForm").addEventListener("submit",e=>{e.preventDefault();const title=$("memoTitle").value.trim(),body=$("memoBody").value.trim();if(!title||!body)return;data.memos.push({id:uid(),title,body,date:dateLabel()});$("memoTitle").value="";$("memoBody").value="";save();notify("メモを保存したよ");});
  $("memoryForm").addEventListener("submit",e=>{e.preventDefault();const title=$("memoryTitle").value.trim(),content=$("memoryContent").value.trim();if(!title||!content)return;data.memories=data.memories||[];data.memories.unshift({id:uid(),category:$("memoryCategory").value,title,content,projectId:$("memoryProject").value||null,importance:Number($("memoryImportance").value)||3,updatedAt:new Date().toISOString(),source:"user",confirmed:$("memoryConfirmed").checked});$("memoryTitle").value="";$("memoryContent").value="";$("memoryConfirmed").checked=true;save();notify("メモリーを保存したよ");});
  $("memoryContextEnabled").addEventListener("change",e=>{data.memoryContextEnabled=e.target.checked;save();notify(e.target.checked?"確認済みメモリーをチャットで使用します":"メモリーのチャット共有を停止しました");});
  function renderMemorySuggestions(){
    const root=$("memorySuggestionList");if(!root)return;
    root.innerHTML=memorySuggestions.map((m,i)=>`<article class="memo-card memory-suggestion"><div class="memory-card-actions"><span class="memory-tag">保存候補</span><span class="memory-tag">${esc(({profile:"プロフィール",project:"プロジェクト",preference:"好み・方針",workflow:"作業手順"})[m.category]||"その他")}</span></div><h4>${esc(m.title)}</h4><p>${esc(m.content)}</p><small>提案理由：${esc(m.reason||"会話で明確に共有された継続情報")}</small><div class="memory-suggestion-actions"><button class="primary-btn" type="button" data-suggestion-save="${i}">この内容を記憶する</button><button class="secondary-btn" type="button" data-suggestion-dismiss="${i}">今回は保存しない</button></div></article>`).join("");
    $("memorySuggestionEmpty").hidden=memorySuggestions.length>0;
  }
  $("suggestMemoriesBtn").addEventListener("click",async()=>{
    const button=$("suggestMemoriesBtn"),endpoint=getChatConfig().endpoint;
    if(!data.chatMessages.some(m=>m.role==="user")){notify("会話がたまってから候補を作ろう");return;}
    if(!endpoint){notify("先に設定でWorkerのURLを登録してね");return;}
    if(!getAuthToken()){notify("先に設定画面でログインしてね");return;}
    button.disabled=true;button.textContent="会話を確認中…";
    $("memorySuggestionStatus").textContent="直近の会話から、長く役立つ情報だけを探しています。";
    try{
      const messages=data.chatMessages.slice(-12).map(m=>({role:m.role,content:m.content.slice(0,2000)}));
      const response=await fetch(endpoint+"/memory/suggest",{method:"POST",credentials:"omit",headers:authHeaders({"Content-Type":"text/plain;charset=UTF-8"}),body:JSON.stringify({messages})});
      const result=await response.json().catch(()=>({}));
      if(response.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました。再ログインしてください。");}
      if(!response.ok)throw new Error(result.error||"HTTP "+response.status);
      memorySuggestions=Array.isArray(result.suggestions)?result.suggestions:[];
      renderMemorySuggestions();
      $("memorySuggestionStatus").textContent=memorySuggestions.length?"候補を確認して、残したいものだけ保存してね。":"今回の会話には、長期保存に向く明確な情報は見つかりませんでした。";
    }catch(err){$("memorySuggestionStatus").textContent="候補を作れませんでした："+err.message;}
    finally{button.disabled=false;button.textContent="最近の会話から記憶候補を探す";}
  });
  $("memorySuggestionList").addEventListener("click",e=>{
    const saveIndex=e.target.closest("[data-suggestion-save]")?.dataset.suggestionSave;
    const dismissIndex=e.target.closest("[data-suggestion-dismiss]")?.dataset.suggestionDismiss;
    if(saveIndex!==undefined){const m=memorySuggestions[Number(saveIndex)];if(!m)return;
      data.memories=data.memories||[];
      const duplicate=data.memories.some(x=>String(x.title).trim().toLowerCase()===m.title.trim().toLowerCase()&&String(x.content).trim().toLowerCase()===m.content.trim().toLowerCase());
      if(duplicate){notify("同じ内容のメモリーがすでにあるよ");memorySuggestions.splice(Number(saveIndex),1);}
      else{data.memories.unshift({id:uid(),category:m.category,title:m.title.slice(0,100),content:m.content.slice(0,1000),projectId:null,importance:Math.max(1,Math.min(5,Number(m.importance)||3)),updatedAt:new Date().toISOString(),source:"assistant_suggestion",confirmed:true});memorySuggestions.splice(Number(saveIndex),1);notify("確認した内容をメモリーに保存したよ");}
      save();renderMemorySuggestions();
    }else if(dismissIndex!==undefined){memorySuggestions.splice(Number(dismissIndex),1);renderMemorySuggestions();}
  });
  $("memoryList").addEventListener("click",async e=>{const confirmId=e.target.closest("[data-memory-confirm]")?.dataset.memoryConfirm;const editId=e.target.closest("[data-memory-edit]")?.dataset.memoryEdit;const deleteId=e.target.closest("[data-memory-delete]")?.dataset.memoryDelete;const list=data.memories||[];if(confirmId){const m=list.find(x=>x.id===confirmId);if(m){m.confirmed=!m.confirmed;m.updatedAt=new Date().toISOString();save();notify(m.confirmed?"内容を確認済みにしたよ":"未確認に戻したよ");}}else if(editId){const m=list.find(x=>x.id===editId);if(m){const title=prompt("メモリーのタイトル",m.title);if(title===null)return;const content=prompt("記憶する内容",m.content);if(content===null)return;if(!title.trim()||!content.trim()){notify("タイトルと内容を入力してね");return;}m.title=title.trim().slice(0,120);m.content=content.trim().slice(0,5000);m.updatedAt=new Date().toISOString();save();notify("メモリーを更新したよ");}}else if(deleteId){if(confirm("このメモリーを削除しますか？")){const archived=await archiveKnowledgeItem(deleteId);if(!archived){data.deletedMemoryIds=data.deletedMemoryIds||[];if(!data.deletedMemoryIds.includes(deleteId))data.deletedMemoryIds.push(deleteId);}data.memories=list.filter(x=>x.id!==deleteId);save();notify(archived?"メモリーを削除・アーカイブしたよ":"端末から削除したよ。クラウド側は次回同期時に反映するね");}}});
  const detailDialog=$("detailDialog");
  function showDetail(){if(!detailDialog)return;try{if(typeof detailDialog.showModal==="function"&&!detailDialog.open){detailDialog.showModal();}else{detailDialog.setAttribute("open","");}}catch(err){detailDialog.setAttribute("open","");}}
  function hideDetail(){if(!detailDialog)return;try{if(typeof detailDialog.close==="function"&&detailDialog.open)detailDialog.close();else detailDialog.removeAttribute("open");}catch(err){detailDialog.removeAttribute("open");}}
  function openTask(id){const t=data.tasks.find(x=>x.id===id);if(!t)return;const steps=Array.isArray(t.steps)?t.steps:[];const pct=taskProgress(t);$("detailContent").innerHTML=`<div class="detail-head"><div><p class="eyebrow">TASK DETAIL</p><h2 id="detailTitle">${esc(t.title)}</h2></div><button class="detail-close" data-close-detail aria-label="閉じる">×</button></div><div class="detail-progress"><div><b>進捗</b><strong>${pct}%</strong></div><span class="progress-track"><i style="width:${pct}%"></i></span><small>${t.done?"完了":steps.length?steps.filter(s=>s.done).length+" / "+steps.length+" ステップ完了":"ステップを追加すると進捗率が自動計算されます"}</small></div><form id="taskDetailForm" data-task-id="${t.id}" class="detail-form"><label>タスク名<input name="title" maxlength="120" required value="${esc(t.title)}"></label><label>説明<textarea name="description" rows="3" maxlength="2000" placeholder="目的や完了条件を記入">${esc(t.description||"")}</textarea></label><div class="detail-two"><label>期限<input type="date" name="dueDate" value="${esc(t.dueDate||"")}"></label><label>優先度<select name="priority"><option value="1" ${t.priority===1?"selected":""}>高</option><option value="2" ${(!t.priority||t.priority===2)?"selected":""}>通常</option><option value="3" ${t.priority===3?"selected":""}>低</option></select></label></div><label>所属プロジェクト<select name="projectId"><option value="">未分類</option>${data.projects.map(p=>`<option value="${p.id}" ${t.projectId===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select></label><label>現在の進捗 <strong class="range-value">${pct}%</strong><input type="range" name="progress" min="0" max="100" step="5" value="${pct}" ${steps.length?"disabled":""}><small class="muted">${steps.length?"完了ステップから自動計算中":"スライダーで進捗を更新できます"}</small></label><label>次にやること<input name="nextAction" maxlength="160" value="${esc(t.nextAction||"")}" placeholder="例：見積もりを確認する"></label><label>メモ<textarea name="notes" rows="3" maxlength="3000" placeholder="作業メモ・気づき">${esc(t.notes||"")}</textarea></label><label>この部屋専用の記憶・背景<textarea name="roomMemory" rows="4" maxlength="3000" placeholder="このタスクで決めたこと、前提、重要な経緯など。次回この部屋に戻ったときも参照します。">${esc(t.roomMemory||"")}</textarea></label><button class="primary-btn" type="submit">変更を保存</button></form><section class="detail-section"><h3>完了ステップ</h3><div class="step-list">${steps.map((s,i)=>`<label class="step-row"><input type="checkbox" data-step-task="${t.id}" data-step-index="${i}" ${s.done?"checked":""}><span class="${s.done?"step-done":""}">${esc(s.title)}</span><button type="button" class="delete-btn" data-delete-step="${t.id}" data-step-index="${i}">×</button></label>`).join("")||'<p class="muted">小さな作業に分けると、進捗が見えるようになるよ。</p>'}</div><form id="stepForm" data-task-id="${t.id}" class="inline-form"><input name="stepTitle" maxlength="120" placeholder="次のステップを追加…" required><button class="secondary-btn">追加</button></form></section><div class="detail-footer"><span>作成 ${new Date(t.createdAt).toLocaleDateString("ja-JP")}</span><button class="secondary-btn" data-toggle-detail="${t.id}">${t.done?"未完了に戻す":"タスクを完了"}</button></div>`;showDetail();}
  function openProject(id){const p=data.projects.find(x=>x.id===id);if(!p)return;const s=projectStats(p);const tasks=data.tasks.filter(t=>t.projectId===id);$("detailContent").innerHTML=`<div class="detail-head"><div><p class="eyebrow">PROJECT WORKSPACE</p><h2 id="detailTitle">${esc(p.name)}</h2></div><button class="detail-close" data-close-detail aria-label="閉じる">×</button></div><div class="detail-progress"><div><b>プロジェクト進捗</b><strong>${s.percent}%</strong></div><span class="progress-track"><i style="width:${s.percent}%"></i></span><small>${s.done} / ${s.total} タスク完了</small></div><form id="projectDetailForm" data-project-id="${p.id}" class="detail-form"><label>プロジェクト名<input name="name" maxlength="60" required value="${esc(p.name)}"></label><label>概要・目的<textarea name="description" rows="3" maxlength="1000">${esc(p.description||"")}</textarea></label><button class="primary-btn">プロジェクト情報を保存</button></form><section class="detail-section"><h3>このプロジェクトのタスク</h3><ul class="task-list large">${tasks.map(taskMarkup).join("")||'<li class="muted">まだタスクがありません。</li>'}</ul><form id="projectTaskForm" data-project-id="${p.id}" class="inline-form"><input name="title" maxlength="120" placeholder="このプロジェクトのタスクを追加…" required><button class="secondary-btn">追加</button></form></section>`;showDetail();}
  detailDialog.addEventListener("click",e=>{if(e.target===detailDialog||e.target.closest("[data-close-detail]"))hideDetail();});
  // Close the task detail only when a touch gesture starts at the left screen edge and moves right.
  let detailEdgeSwipe=null;
  detailDialog.addEventListener("pointerdown",e=>{
    if(!detailDialog.open||e.pointerType!=="touch"||e.clientX>28)return;
    detailEdgeSwipe={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};
  },{passive:true});
  detailDialog.addEventListener("pointermove",e=>{
    if(!detailEdgeSwipe||e.pointerType!=="touch")return;
    detailEdgeSwipe.lastX=e.clientX;detailEdgeSwipe.lastY=e.clientY;
  },{passive:true});
  detailDialog.addEventListener("pointerup",e=>{
    if(!detailEdgeSwipe||e.pointerType!=="touch")return;
    const start=detailEdgeSwipe;detailEdgeSwipe=null;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(dx>=88&&dx>Math.abs(dy)*1.35)hideDetail();
  },{passive:true});
  detailDialog.addEventListener("pointercancel",()=>{detailEdgeSwipe=null;},{passive:true});
  detailDialog.addEventListener("submit",e=>{e.preventDefault();const f=e.target;if(f.id==="taskDetailForm"){const t=data.tasks.find(x=>x.id===f.dataset.taskId);if(!t)return;const v=new FormData(f);const nextProgress=t.steps?.length?taskProgress(t):Number(v.get("progress")||0);Object.assign(t,{title:v.get("title").trim(),description:v.get("description"),dueDate:v.get("dueDate"),priority:Number(v.get("priority")),projectId:v.get("projectId")||null,notes:v.get("notes"),roomMemory:v.get("roomMemory")||"",progress:nextProgress,done:t.steps?.length?Boolean(t.steps.length&&t.steps.every(s=>s.done)):nextProgress>=100,nextAction:v.get("nextAction")||"",updatedAt:new Date().toISOString()});save();openTask(t.id);notify("タスクを更新したよ");}else if(f.id==="stepForm"){const t=data.tasks.find(x=>x.id===f.dataset.taskId);const title=new FormData(f).get("stepTitle").trim();if(t&&title){t.steps=Array.isArray(t.steps)?t.steps:[];t.steps.push({title,done:false});t.done=false;t.updatedAt=new Date().toISOString();save();openTask(t.id);}}else if(f.id==="projectDetailForm"){const p=data.projects.find(x=>x.id===f.dataset.projectId);if(!p)return;const v=new FormData(f);p.name=v.get("name").trim();p.description=v.get("description");save();openProject(p.id);notify("プロジェクトを更新したよ");}else if(f.id==="projectTaskForm"){const p=data.projects.find(x=>x.id===f.dataset.projectId);const title=new FormData(f).get("title").trim();if(p&&title){addTask(title,2,p.id);openProject(p.id);}}});
  detailDialog.addEventListener("input",e=>{if(e.target.name==="progress"){const out=e.target.closest("label")?.querySelector(".range-value");if(out)out.textContent=e.target.value+"%";}});detailDialog.addEventListener("change",e=>{const c=e.target.closest("[data-step-task]");if(c){const t=data.tasks.find(x=>x.id===c.dataset.stepTask);if(t&&t.steps?.[Number(c.dataset.stepIndex)]){t.steps[Number(c.dataset.stepIndex)].done=c.checked;t.done=t.steps.length>0&&t.steps.every(s=>s.done);t.updatedAt=new Date().toISOString();save();openTask(t.id);}}});
  detailDialog.addEventListener("click",e=>{const d=e.target.closest("[data-delete-step]");if(d){const t=data.tasks.find(x=>x.id===d.dataset.deleteStep);if(t){t.steps.splice(Number(d.dataset.stepIndex),1);t.done=t.steps.length>0&&t.steps.every(s=>s.done);t.updatedAt=new Date().toISOString();save();openTask(t.id);}}const done=e.target.closest("[data-toggle-detail]");if(done){const t=data.tasks.find(x=>x.id===done.dataset.toggleDetail);if(t){t.done=!t.done;if(t.steps?.length)t.steps.forEach(s=>s.done=t.done);if(t.done)t.progress=100;else if(!t.steps?.length)t.progress=Math.min(Number(t.progress)||0,95);t.updatedAt=new Date().toISOString();save();openTask(t.id);}}});
  // Allow horizontal swipes to move through the main tab sequence on touch devices.
  const mainContent=document.querySelector("main");
  const swipeViewOrder=["homeView","scheduleView","todoView","healthView","gourmetView","projectsView","memoryView"];
  let tabSwipe=null;
  if(mainContent){
    mainContent.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="touch"||e.target.closest("button,a,input,textarea,select,label,[contenteditable='true'],dialog"))return;
      const activeView=document.querySelector(".view.active");
      const viewIndex=activeView?swipeViewOrder.indexOf(activeView.id):-1;
      if(viewIndex<0)return;
      tabSwipe={viewIndex,x:e.clientX,y:e.clientY,pointerId:e.pointerId};
    },{passive:true});
    mainContent.addEventListener("pointerup",e=>{
      if(!tabSwipe||e.pointerType!=="touch"||e.pointerId!==tabSwipe.pointerId)return;
      const start=tabSwipe;tabSwipe=null;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if(Math.abs(dx)<72||Math.abs(dx)<Math.abs(dy)*1.35)return;
      const nextIndex=start.viewIndex+(dx<0?1:-1);
      if(nextIndex>=0&&nextIndex<swipeViewOrder.length)showView(swipeViewOrder[nextIndex]);
    },{passive:true});
    mainContent.addEventListener("pointercancel",()=>{tabSwipe=null;},{passive:true});
  }
  document.addEventListener("click",e=>{
    const taskOpen=e.target.closest("[data-open-task]");if(taskOpen){openTask(taskOpen.dataset.openTask);return;}
    const projectOpen=e.target.closest("[data-open-project]");if(projectOpen){openProject(projectOpen.dataset.openProject);return;}
    const toggle=e.target.closest("[data-toggle]");if(toggle){const t=data.tasks.find(x=>x.id===toggle.dataset.toggle);if(t){t.done=toggle.checked;if(t.steps?.length)t.steps.forEach(s=>s.done=t.done);if(t.done)t.progress=100;else if(!t.steps?.length)t.progress=Math.min(Number(t.progress)||0,95);t.updatedAt=new Date().toISOString();save();notify(t.done?"タスク完了！":"未完了に戻したよ");}return;}
    const dt=e.target.closest("[data-delete-task]");if(dt){if(activeTaskId===dt.dataset.deleteTask){activeTaskId=null;data.activeTaskId=null;}data.tasks=data.tasks.filter(x=>x.id!==dt.dataset.deleteTask);save();notify("タスクと専用ルームを削除したよ");return;}
    const dp=e.target.closest("[data-delete-project]");if(dp){if(confirm("このプロジェクトを削除しますか？")){data.projects=data.projects.filter(x=>x.id!==dp.dataset.deleteProject);save();}return;}
    const dm=e.target.closest("[data-delete-memo]");if(dm){if(confirm("このメモを削除しますか？")){data.memos=data.memos.filter(x=>x.id!==dm.dataset.deleteMemo);save();}return;}
    const dg=e.target.closest("[data-delete-gourmet]");if(dg){if(confirm("このグルメ記録を削除しますか？")){data.gourmetEntries=data.gourmetEntries.filter(x=>x.id!==dg.dataset.deleteGourmet);save();}return;}
    const tab=e.target.closest("[data-view]");if(tab){showView(tab.dataset.view);return;}
    const go=e.target.closest("[data-goto]");if(go)showView(go.dataset.goto);
    const f=e.target.closest("[data-filter]");if(f){filter=f.dataset.filter;render();}
  });
  function showView(id){const current=document.querySelector(".view.active");const fromIndex=current?swipeViewOrder.indexOf(current.id):-1;const toIndex=swipeViewOrder.indexOf(id);const direction=fromIndex>=0&&toIndex>=0&&fromIndex!==toIndex?(toIndex>fromIndex?"forward":"back"):null;document.querySelectorAll(".view").forEach(v=>{v.classList.toggle("active",v.id===id);v.classList.remove("view-enter-forward","view-enter-back");});const target=$(id);if(target&&direction){target.classList.add(direction==="forward"?"view-enter-forward":"view-enter-back");target.addEventListener("animationend",()=>target.classList.remove("view-enter-forward","view-enter-back"),{once:true});}document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===id));window.scrollTo({top:0,behavior:"smooth"});}
  let updateReloadRequested = false;
  async function checkForAppUpdate(){
    const button=$("updateAppBtn");
    if(button)button.disabled=true;
    try{
      if(!("serviceWorker" in navigator)){
        notify("この環境ではアプリの自動更新に対応していません。ページを再読み込みしてください。");
        return;
      }
      notify("最新バージョンを確認中…");
      let registration=await navigator.serviceWorker.getRegistration();
      if(!registration)registration=await navigator.serviceWorker.register("./sw.js");
      const previousActive=registration.active;
      await registration.update();
      let installing=registration.installing;
      if(installing){
        await new Promise(resolve=>{
          const finish=()=>resolve();
          installing.addEventListener("statechange",()=>{
            if(installing.state==="activated"||installing.state==="redundant")finish();
          });
          if(installing.state==="activated"||installing.state==="redundant")finish();
          setTimeout(finish,12000);
        });
      }
      registration=await navigator.serviceWorker.getRegistration()||registration;
      if(registration.active && registration.active!==previousActive){
        updateReloadRequested=true;
        notify("更新を適用したよ。画面を読み込み直すね。");
        setTimeout(()=>window.location.reload(),500);
      }else{
        notify("最新版です。更新はありません。");
      }
    }catch(error){
      notify("更新を確認できませんでした。通信状態を確認してね。");
    }finally{
      if(button)button.disabled=false;
    }
  }
  if("serviceWorker" in navigator){
    navigator.serviceWorker.addEventListener("controllerchange",()=>{
      if(updateReloadRequested)window.location.reload();
    });
  }
  function exportData(){const backup={...data};delete backup.chatConfig;const blob=new Blob([JSON.stringify({schema:"claire-home-mk2",version:3,exportedAt:new Date().toISOString(),data:backup},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="claire-home-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);notify("バックアップを書き出したよ");}
  $("updateAppBtn").addEventListener("click",checkForAppUpdate);
  $("settingsBtn").addEventListener("click",()=>showView("settingsView"));
  $("settingsUpdateBtn").addEventListener("click",checkForAppUpdate);
  $("exportBtn").addEventListener("click",exportData);$("settingsExport").addEventListener("click",exportData);
  $("importFile").addEventListener("change",async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      const parsed=JSON.parse(await file.text()),d=parsed?.data||parsed;
      if(!d||!Array.isArray(d.tasks)||!Array.isArray(d.projects)||!Array.isArray(d.memos))throw new Error("invalid");
      if(!confirm("バックアップを現在の端末データに統合します。既存データは削除しません。続けますか？"))return;
      const counts={projects:0,tasks:0,memos:0,memories:0,gourmet:0,events:0,todos:0,health:0};
      const projectIds=new Set(data.projects.map(p=>p.id));
      for(const p of d.projects){
        const existing=data.projects.find(x=>x.id===p.id||x.name===p.name);
        if(!existing){data.projects.push(p);projectIds.add(p.id);counts.projects++;}
        else if(p.description&&(!existing.description||["店舗運営・情報整理","TF-100 / CREA の設計・試作・検証記録","わな猟免許の学習・試験情報・準備","AI秘書の構築"].includes(existing.description)))existing.description=p.description;
      }
      const taskKeys=new Set(data.tasks.map(t=>(t.projectId||"")+"|"+String(t.title||"").trim().toLowerCase()));
      const taskIds=new Set(data.tasks.map(t=>t.id));
      for(const t of d.tasks){const key=(t.projectId||"")+"|"+String(t.title||"").trim().toLowerCase();if(!taskIds.has(t.id)&&!taskKeys.has(key)){data.tasks.push(t);taskIds.add(t.id);taskKeys.add(key);counts.tasks++;}}
      const memoKeys=new Set(data.memos.map(m=>String(m.title||"")+"|"+String(m.body||"")));
      const memoIds=new Set(data.memos.map(m=>m.id));
      for(const m of d.memos){const key=String(m.title||"")+"|"+String(m.body||"");if(!memoIds.has(m.id)&&!memoKeys.has(key)){data.memos.push(m);memoIds.add(m.id);memoKeys.add(key);counts.memos++;}}
      data.memories=Array.isArray(data.memories)?data.memories:[];
      const memoryKeys=new Set(data.memories.map(m=>String(m.title||"")+"|"+String(m.content||"")));
      const memoryIds=new Set(data.memories.map(m=>m.id));
      for(const m of (Array.isArray(d.memories)?d.memories:[])){const key=String(m.title||"")+"|"+String(m.content||"");if(m.id&&!memoryIds.has(m.id)&&!memoryKeys.has(key)&&typeof m.title==="string"&&typeof m.content==="string"){data.memories.push(m);memoryIds.add(m.id);memoryKeys.add(key);counts.memories++;}}
      data.gourmetEntries=Array.isArray(data.gourmetEntries)?data.gourmetEntries:[];
      const gourmetIds=new Set(data.gourmetEntries.map(x=>x.id));
      for(const g of (Array.isArray(d.gourmetEntries)?d.gourmetEntries:[])){if(g.id&&!gourmetIds.has(g.id)&&typeof g.name==="string"){data.gourmetEntries.push(g);gourmetIds.add(g.id);counts.gourmet++;}}
      data.personalEvents=Array.isArray(data.personalEvents)?data.personalEvents:[];
      const eventIds=new Set(data.personalEvents.map(x=>x.id)),eventKeys=new Set(data.personalEvents.map(x=>[x.title,x.date,x.time||""].join("|")));
      for(const item of (Array.isArray(d.personalEvents)?d.personalEvents:[])){const key=[item.title,item.date,item.time||""].join("|");if((item.id&&!eventIds.has(item.id))&&!eventKeys.has(key)){data.personalEvents.push(item);eventIds.add(item.id);eventKeys.add(key);counts.events++;}}
      data.personalTodos=Array.isArray(data.personalTodos)?data.personalTodos:[];
      const todoIds=new Set(data.personalTodos.map(x=>x.id)),todoKeys=new Set(data.personalTodos.map(x=>[x.title,x.dueDate||""].join("|")));
      for(const item of (Array.isArray(d.personalTodos)?d.personalTodos:[])){const key=[item.title,item.dueDate||""].join("|");if((item.id&&!todoIds.has(item.id))&&!todoKeys.has(key)){data.personalTodos.push(item);todoIds.add(item.id);todoKeys.add(key);counts.todos++;}}
      data.healthSnapshots=Array.isArray(data.healthSnapshots)?data.healthSnapshots:[];
      for(const incoming of (Array.isArray(d.healthSnapshots)?d.healthSnapshots:[])){
        if(!incoming||typeof incoming.date!=="string")continue;
        const index=data.healthSnapshots.findIndex(x=>x.date===incoming.date);
        if(index<0){data.healthSnapshots.push(incoming);counts.health++;continue;}
        const current=data.healthSnapshots[index],merged={...incoming,...current,date:incoming.date};
        for(const field of ["steps","walkingDistanceKm","cyclingDistanceKm","sleepHours","activeEnergyKcal"])if(merged[field]===null||merged[field]===undefined)merged[field]=incoming[field]??null;
        const workouts=new Map();
        for(const w of [...(Array.isArray(incoming.workouts)?incoming.workouts:[]),...(Array.isArray(current.workouts)?current.workouts:[])])workouts.set((w.startTime||"")+"|"+(w.type||""),w);
        merged.workouts=[...workouts.values()].slice(-100);
        const commute=new Map();
        for(const trip of [...(Array.isArray(incoming.commute)?incoming.commute:[]),...(Array.isArray(current.commute)?current.commute:[])])commute.set([trip.mode,trip.label,trip.origin,trip.destination,trip.distanceKm,trip.durationMinutes].join("|"),trip);
        merged.commute=[...commute.values()].slice(-20);
        data.healthSnapshots[index]=merged;
      }
      data.healthSnapshots.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
      data.healthSnapshots=data.healthSnapshots.slice(0,365);
      data.deletedMemoryIds=[...new Set([...(data.deletedMemoryIds||[]),...(Array.isArray(d.deletedMemoryIds)?d.deletedMemoryIds:[])])];
      save();
      notify("統合完了：プロジェクト"+counts.projects+"・タスク"+counts.tasks+"・メモ"+counts.memos+"・記憶"+counts.memories+"・グルメ"+counts.gourmet+"・予定"+counts.events+"・ToDo"+counts.todos+"・健康日"+counts.health+"件");
    }catch(err){alert("読み込めないファイルです。CLAIRE HOMEのJSONバックアップを選んでね。");}
    finally{e.target.value="";}
  });
  $("resetBtn").addEventListener("click",()=>{if(confirm("この端末のローカルデータ（タスク・プロジェクト・メモ・記憶・健康・グルメ等）をすべて消去します。Cloudflare D1のクラウド記憶は消去されません。続けますか？")&&confirm("端末内のデータ消去は取り消せません。本当に消去しますか？")){data={...structuredClone(initial),memoryContextEnabled:false,chatMessages:[]};save();renderChat();notify("端末内データを初期化しました。クラウド記憶は保持されています。");}});
  function online(){const on=navigator.onLine;$("connection").innerHTML=on?"<i></i> ONLINE":"<i style='background:#d9b878'></i> OFFLINE";}
  window.addEventListener("online",online);window.addEventListener("offline",online);online();render();

  // Claire chat: local history and short-lived password-authenticated Worker sessions.
  const CHAT_CONFIG_KEY="claire-chat-config-v1";
  const AUTH_SESSION_KEY="claire-auth-session-v1";
  let chatBusy=false;
  function getChatConfig(){try{const saved=JSON.parse(localStorage.getItem(CHAT_CONFIG_KEY))||{};return {endpoint:saved.endpoint||""};}catch(e){return {endpoint:""};}}
  function saveChatConfig(config){localStorage.setItem(CHAT_CONFIG_KEY,JSON.stringify({endpoint:config.endpoint}));}
  function hasWorkerEndpoint(){return Boolean(getChatConfig().endpoint);}
  function getAuthSession(){
    try{
      const session=JSON.parse(localStorage.getItem(AUTH_SESSION_KEY))||{};
      if(!session.token||!session.expiresAt||Date.parse(session.expiresAt)<=Date.now()){localStorage.removeItem(AUTH_SESSION_KEY);return null;}
      return session;
    }catch(e){localStorage.removeItem(AUTH_SESSION_KEY);return null;}
  }
  function getAuthToken(){return getAuthSession()?.token||"";}
  function setAuthSession(session){localStorage.setItem(AUTH_SESSION_KEY,JSON.stringify(session));updateAuthUI();}
  function clearAuthSession(){localStorage.removeItem(AUTH_SESSION_KEY);updateAuthUI();}
  function authHeaders(headers={}){return {...headers,Authorization:"Bearer "+getAuthToken()};}

  const KNOWLEDGE_CONFIG_KEY="claire-knowledge-api-v1";
  function getKnowledgeConfig(){
    try{
      const saved=JSON.parse(localStorage.getItem(KNOWLEDGE_CONFIG_KEY))||{};
      return {endpoint:(saved.endpoint||getChatConfig().endpoint||"").replace(/\/$/,"")};
    }catch(e){return {endpoint:getChatConfig().endpoint||""};}
  }
  function setKnowledgeStatus(message,connected=false){
    const status=$("knowledgeCloudStatus"),detail=$("knowledgeSyncStatus");
    if(status){status.innerHTML='<i></i> '+(connected?"接続済み":"未接続");status.classList.toggle("connected",connected);}
    if(detail)detail.textContent=message;
  }
  function initKnowledgeSettings(){
    const config=getKnowledgeConfig();
    if($("knowledgeEndpoint"))$("knowledgeEndpoint").value=config.endpoint;
    if(getAuthToken())setKnowledgeStatus("本人認証済み。D1の状態を確認できます。",true);
    else setKnowledgeStatus("Worker URLを保存し、専用パスフレーズでログインしてください。");
  }
  $("knowledgeSaveEndpoint").addEventListener("click",()=>{
    const endpoint=$("knowledgeEndpoint").value.trim().replace(/\/$/,"");
    if(!/^https:\/\//.test(endpoint)){setKnowledgeStatus("https:// から始まるWorker URLを入力してください。");return;}
    localStorage.setItem(KNOWLEDGE_CONFIG_KEY,JSON.stringify({endpoint}));
    setKnowledgeStatus("Worker URLをこの端末に保存しました。次にログインしてください。");
    notify("接続先を保存したよ");
  });
  $("knowledgeLogin").addEventListener("click",async()=>{
    const endpoint=getKnowledgeConfig().endpoint,password=$("knowledgePassword").value;
    if(!endpoint){setKnowledgeStatus("先にWorker URLを保存してください。");return;}
    if(password.length<16){setKnowledgeStatus("専用パスフレーズは16文字以上にしてください。");return;}
    const button=$("knowledgeLogin");button.disabled=true;button.textContent="認証中…";
    try{
      const response=await fetch(endpoint+"/auth/login",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.token)throw new Error(result.error||"HTTP "+response.status);
      setAuthSession({token:result.token,expiresAt:result.expiresAt});
      loadHealthFromCloud(true);
      $("knowledgePassword").value="";
      setKnowledgeStatus("ログイン済み。D1の接続を確認できます。",true);
      notify("本人認証が完了したよ");
    }catch(error){setKnowledgeStatus("ログインできませんでした："+error.message);}
    finally{button.disabled=false;button.textContent="ログイン";}
  });
  $("knowledgeLogout").addEventListener("click",()=>{
    clearAuthSession();setKnowledgeStatus("ログアウトしました。");notify("ログアウトしたよ");
  });
  async function archiveKnowledgeItem(id){
    const endpoint=getKnowledgeConfig().endpoint;
    if(!endpoint||!getAuthToken())return false;
    try{
      const response=await fetch(endpoint+"/knowledge/items/"+encodeURIComponent(id),{method:"DELETE",credentials:"omit",headers:authHeaders()});
      if(response.status===404)return true;
      if(response.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました");}
      if(!response.ok)throw new Error("HTTP "+response.status);
      return true;
    }catch(error){setKnowledgeStatus("クラウド側のアーカイブは未確認です："+error.message);return false;}
  }
  $("knowledgeSync").addEventListener("click",async()=>{
    const endpoint=getKnowledgeConfig().endpoint,button=$("knowledgeSync");
    if(!endpoint){setKnowledgeStatus("先にWorker URLを保存してください。");return;}
    if(!getAuthToken()){setKnowledgeStatus("先に専用パスフレーズでログインしてください。");return;}
    button.disabled=true;button.textContent="内容を確認中…";
    try{
      // Read-only preflight: do not upload, archive, or change local records before confirmation.
      const healthResponse=await fetch(endpoint+"/knowledge/health",{headers:authHeaders(),credentials:"omit"});
      const health=await healthResponse.json().catch(()=>({}));
      if(healthResponse.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました。再ログインしてください。");}
      if(!healthResponse.ok)throw new Error(health.error||"D1が未設定です (HTTP "+healthResponse.status+")");
      const remoteItems=[];
      for(let offset=0;offset<10000;offset+=500){
        const listResponse=await fetch(endpoint+"/knowledge/items?type=memory&limit=500&offset="+offset,{headers:authHeaders(),credentials:"omit"});
        const list=await listResponse.json().catch(()=>({}));
        if(!listResponse.ok)throw new Error(list.error||"記憶を取得できませんでした。");
        const page=Array.isArray(list.items)?list.items:[];
        remoteItems.push(...page);
        if(!list.hasMore)break;
        if(offset>=9500)throw new Error("クラウド記憶が5,000件を超えています。安全のため同期を中止しました。");
      }
      const localItems=Array.isArray(data.memories)?data.memories:[];
      const remoteMap=new Map(remoteItems.map(item=>[item.id,item]));
      const pendingDeletes=Array.isArray(data.deletedMemoryIds)?data.deletedMemoryIds.slice():[];
      let newUploads=0,localUpdates=0,remoteDownloads=0,remoteNewer=0;
      for(const local of localItems){
        const remote=remoteMap.get(local.id);
        if(!remote)newUploads++;
        else{
          const localDate=Date.parse(local.updatedAt||local.createdAt||0)||0;
          const remoteDate=Date.parse(remote.updatedAt||0)||0;
          if(localDate>remoteDate)localUpdates++;
          else if(remoteDate>localDate)remoteNewer++;
          remoteMap.delete(local.id);
        }
      }
      remoteDownloads=remoteMap.size;
      const preview="同期内容の確認\n\n端末内の記憶："+localItems.length+"件\nクラウド内の記憶："+remoteItems.length+"件\n新規送信："+newUploads+"件\n端末側の更新を送信："+localUpdates+"件\nクラウドから受信："+remoteDownloads+"件\nクラウド側の新しい内容を採用："+remoteNewer+"件\n削除待ち（クラウドでアーカイブ）："+pendingDeletes.length+"件\n\nこの内容で同期を実行しますか？";
      setKnowledgeStatus("同期前確認：端末 "+localItems.length+" 件・クラウド "+remoteItems.length+" 件。確認待ちです。",true);
      if(!window.confirm(preview)){
        setKnowledgeStatus("同期をキャンセルしました。端末・クラウドの記憶は変更していません。",true);
        return;
      }
      button.textContent="同期中…";
      // Apply queued archives only after explicit confirmation.
      for(const id of pendingDeletes){
        const response=await fetch(endpoint+"/knowledge/items/"+encodeURIComponent(id),{method:"DELETE",credentials:"omit",headers:authHeaders()});
        if(response.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました。");}
        if(response.status!==404&&!response.ok){const result=await response.json().catch(()=>({}));throw new Error(result.error||"削除の同期に失敗しました。");}
        data.deletedMemoryIds=data.deletedMemoryIds.filter(value=>value!==id);
      }
      const currentRemoteMap=new Map(remoteItems.map(item=>[item.id,item]));
      let uploaded=0,downloaded=0,keptRemote=0;
      for(const local of localItems){
        const remote=currentRemoteMap.get(local.id);
        if(!remote){
          const response=await fetch(endpoint+"/knowledge/items",{method:"POST",credentials:"omit",headers:authHeaders({"Content-Type":"text/plain;charset=UTF-8"}),body:JSON.stringify({...local,type:"memory",updatedAt:local.updatedAt||new Date().toISOString()})});
          const result=await response.json().catch(()=>({}));
          if(!response.ok)throw new Error(result.error||"記憶をアップロードできませんでした。");
          uploaded++;
        }else{
          const localDate=Date.parse(local.updatedAt||local.createdAt||0)||0;
          const remoteDate=Date.parse(remote.updatedAt||0)||0;
          if(localDate>remoteDate){
            const response=await fetch(endpoint+"/knowledge/items",{method:"POST",credentials:"omit",headers:authHeaders({"Content-Type":"text/plain;charset=UTF-8"}),body:JSON.stringify({...local,type:"memory"})});
            const result=await response.json().catch(()=>({}));
            if(!response.ok)throw new Error(result.error||"更新を保存できませんでした。");
            uploaded++;
          }else if(remoteDate>localDate){
            Object.assign(local,{category:remote.category,title:remote.title,content:remote.content,projectId:remote.projectId||null,importance:remote.importance,source:remote.source,confirmed:remote.confirmed,updatedAt:remote.updatedAt});
            keptRemote++;
          }
          currentRemoteMap.delete(local.id);
        }
      }
      for(const remote of currentRemoteMap.values()){
        data.memories.push({id:remote.id,category:remote.category,title:remote.title,content:remote.content,projectId:remote.projectId||null,importance:remote.importance,source:remote.source,confirmed:remote.confirmed,updatedAt:remote.updatedAt});
        downloaded++;
      }
      save();
      setKnowledgeStatus("同期完了：送信 "+uploaded+" 件・受信 "+downloaded+" 件・クラウド優先 "+keptRemote+" 件。D1保存 "+health.active+" 件。",true);
      notify("クレアの記憶庫を同期したよ");
    }catch(error){setKnowledgeStatus("同期できませんでした："+error.message, false);}
    finally{button.disabled=false;button.textContent="記憶を同期する";}
  });
  const HEALTH_DEVICE_TOKEN_KEY="claire-health-device-token-v1";
  const HEALTH_CLOUD_ENABLED_KEY="claire-health-cloud-enabled-v1";
  function healthCloudEndpoint(){return getKnowledgeConfig().endpoint;}
  function setHealthCloudStatus(message,connected=false){
    const status=$("healthCloudStatus"),pill=$("healthCloudPill");
    if(status)status.textContent=message;
    if(pill){pill.innerHTML="<i></i> "+(connected?"PRIVATE D1":"LOCAL ONLY");pill.classList.toggle("connected",connected);}
  }
  function mergeHealthRecord(existing,incoming){
    const a=existing||{},b=incoming||{};
    const aTime=Date.parse(a.updatedAt||0)||0,bTime=Date.parse(b.updatedAt||0)||0;
    const newer=bTime>=aTime?b:a,older=newer===b?a:b;
    const merged={...older,...newer,date:b.date||a.date};
    for(const field of ["steps","walkingDistanceKm","cyclingDistanceKm","sleepHours","activeEnergyKcal","heartRateBpm","restingHeartRateBpm","bloodOxygenPercent","weightKg"]){
      if(merged[field]===null||merged[field]===undefined)merged[field]=older[field]??null;
    }
    const workouts=new Map();
    for(const w of [...(Array.isArray(a.workouts)?a.workouts:[]),...(Array.isArray(b.workouts)?b.workouts:[])])workouts.set((w.startTime||"")+"|"+(w.type||""),w);
    merged.workouts=[...workouts.values()].slice(-100);
    return merged;
  }
  function mergeHealthRecordsIntoLocal(remote){
    let changed=false;
    data.healthSnapshots=Array.isArray(data.healthSnapshots)?data.healthSnapshots:[];
    for(const incoming of remote||[]){
      if(!incoming||typeof incoming.date!=="string")continue;
      const index=data.healthSnapshots.findIndex(item=>item.date===incoming.date);
      if(index<0){data.healthSnapshots.push(incoming);changed=true;}
      else{
        const current=data.healthSnapshots[index],merged=mergeHealthRecord(current,incoming);
        if(JSON.stringify(current)!==JSON.stringify(merged)){data.healthSnapshots[index]=merged;changed=true;}
      }
    }
    data.healthSnapshots.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    data.healthSnapshots=data.healthSnapshots.slice(0,365);
    if(changed)save();else renderHealth();
    return changed;
  }
  async function healthCloudFetch(path,options={}){
    const endpoint=healthCloudEndpoint();
    if(!endpoint)throw Error("先にメモリー画面でWorker URLを保存してください。");
    if(!getAuthToken())throw Error("先にメモリー画面で専用パスフレーズを使ってログインしてください。");
    const response=await fetch(endpoint+path,{...options,credentials:"omit",headers:authHeaders(options.headers||{})});
    const result=await response.json().catch(()=>({}));
    if(response.status===401){clearAuthSession();throw Error("ログインの有効期限が切れました。再ログインしてください。");}
    if(!response.ok)throw Error(result.error||"HTTP "+response.status);
    return result;
  }
  async function pushHealthSnapshotsToCloud(snapshots,silent=true){
    if(localStorage.getItem(HEALTH_CLOUD_ENABLED_KEY)!=="true"||!getAuthToken()||!healthCloudEndpoint())return 0;
    const rows=(snapshots||[]).filter(x=>x&&x.date).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    let uploaded=0;
    for(let i=0;i<rows.length;i+=50){
      const result=await healthCloudFetch("/health/snapshots",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({snapshots:rows.slice(i,i+50)})});
      uploaded+=Number(result.saved)||0;
    }
    if(!silent)setHealthCloudStatus("健康データ "+uploaded+" 日分を非公開D1へ保存しました。",true);
    return uploaded;
  }
  async function loadHealthFromCloud(silent=true){
    if(localStorage.getItem(HEALTH_CLOUD_ENABLED_KEY)!=="true"||!getAuthToken()||!healthCloudEndpoint())return;
    try{
      const result=await healthCloudFetch("/health/snapshots");
      mergeHealthRecordsIntoLocal(result.snapshots||[]);
      setHealthCloudStatus("非公開D1と接続中 · "+(result.count||0)+" 日分を保存済み",true);
    }catch(error){if(!silent)setHealthCloudStatus("クラウドから読み込めませんでした："+error.message,false);}
  }
  async function activateHealthCloud(){
    const endpoint=healthCloudEndpoint();
    if(!endpoint||!getAuthToken()){
      setHealthCloudStatus("メモリー画面でWorker URLを保存し、専用パスフレーズでログインしてください。");
      showView("memoryView");return;
    }
    const oldToken=localStorage.getItem(HEALTH_DEVICE_TOKEN_KEY)||"";
    if(oldToken&&!confirm("iPhoneショートカット用トークンを再発行します。現在のショートカットに登録済みの古いトークンは使えなくなります。続けますか？"))return;
    const button=$("healthCloudEnable");button.disabled=true;button.textContent="設定中…";
    try{
      const result=await healthCloudFetch("/health/device-token",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:"{}"});
      if(!result.token)throw Error("トークンを受け取れませんでした。");
      localStorage.setItem(HEALTH_DEVICE_TOKEN_KEY,result.token);
      localStorage.setItem(HEALTH_CLOUD_ENABLED_KEY,"true");
      $("healthDeviceToken").value=result.token;
      const count=await pushHealthSnapshotsToCloud(data.healthSnapshots||[],true);
      const remote=await healthCloudFetch("/health/snapshots");
      mergeHealthRecordsIntoLocal(remote.snapshots||[]);
      setHealthCloudStatus("自動同期を有効化しました · 既存 "+count+" 日分を保存 · D1合計 "+(remote.count||0)+" 日分",true);
      notify("健康データの非公開同期を有効にしたよ");
    }catch(error){setHealthCloudStatus("設定できませんでした："+error.message,false);}
    finally{button.disabled=false;button.textContent="自動同期を有効にする／トークン再発行";}
  }
  async function syncHealthCloudNow(){
    const button=$("healthCloudSyncNow");button.disabled=true;button.textContent="同期中…";
    try{
      const uploaded=await pushHealthSnapshotsToCloud(data.healthSnapshots||[],true);
      const remote=await healthCloudFetch("/health/snapshots");
      mergeHealthRecordsIntoLocal(remote.snapshots||[]);
      setHealthCloudStatus("同期完了 · 送信 "+uploaded+" 日分 · クラウド "+(remote.count||0)+" 日分",true);
      notify("健康データを同期したよ");
    }catch(error){setHealthCloudStatus("同期できませんでした："+error.message,false);}
    finally{button.disabled=false;button.textContent="今すぐ同期";}
  }
  async function revokeHealthCloud(){
    if(!confirm("iPhoneショートカット用トークンを無効化します。これ以降の自動送信は停止します。D1に保存済みの健康記録は削除されません。続けますか？"))return;
    try{
      await healthCloudFetch("/health/device-token",{method:"DELETE"});
      localStorage.removeItem(HEALTH_DEVICE_TOKEN_KEY);
      localStorage.removeItem(HEALTH_CLOUD_ENABLED_KEY);
      $("healthDeviceToken").value="";
      setHealthCloudStatus("自動同期を停止しました。D1の保存済み記録は保持されています。",false);
      notify("健康データの自動同期を停止したよ");
    }catch(error){setHealthCloudStatus("停止できませんでした："+error.message,false);}
  }
  function initHealthCloudSettings(){
    const token=localStorage.getItem(HEALTH_DEVICE_TOKEN_KEY)||"";
    if($("healthDeviceToken"))$("healthDeviceToken").value=token;
    const enabled=localStorage.getItem(HEALTH_CLOUD_ENABLED_KEY)==="true";
    setHealthCloudStatus(enabled?"自動同期を設定済み。ログイン後にクラウド記録を読み込みます。":"健康記録は端末内のみ。自動同期を有効にすると非公開D1へ保存します。",enabled);
    $("healthCloudEnable")?.addEventListener("click",activateHealthCloud);
    $("healthCloudSyncNow")?.addEventListener("click",syncHealthCloudNow);
    $("healthCloudRevoke")?.addEventListener("click",revokeHealthCloud);
    $("healthDeviceTokenCopy")?.addEventListener("click",async()=>{
      const value=localStorage.getItem(HEALTH_DEVICE_TOKEN_KEY)||"";
      if(!value){setHealthCloudStatus("先に自動同期を有効にしてください。");return;}
      try{await navigator.clipboard.writeText(value);notify("ショートカット用トークンをコピーしたよ");}
      catch{setHealthCloudStatus("コピーできませんでした。トークン欄を長押ししてコピーしてください。",true);}
    });
    $("healthWorkerUrlCopy")?.addEventListener("click",async()=>{
      const value=healthCloudEndpoint();
      if(!value){setHealthCloudStatus("先にメモリー画面でWorker URLを保存してください。");return;}
      try{await navigator.clipboard.writeText(value);notify("Worker URLをコピーしたよ");}
      catch{setHealthCloudStatus("コピーできませんでした："+value,true);}
    });
    if(enabled&&getAuthToken())loadHealthFromCloud(true);
  }

  function updateAuthUI(message){
    const session=getAuthSession(),badge=$("authStatus"),out=$("authMessage");
    if(badge){badge.textContent=session?"ログイン済み":"未ログイン";badge.classList.toggle("pending",!session);}
    if(out&&message)out.textContent=message;
    else if(out)out.textContent=session?"ログイン中です。有効期限："+new Date(session.expiresAt).toLocaleString("ja-JP"):"専用パスフレーズでログインしてください。";
  }
  function renderRoomSelector(){assignRoomDefaults();const select=$("chatRoomSelect");if(!select)return;const current=activeTaskId||"";select.innerHTML='<option value="">共通ルーム</option>'+data.tasks.map(t=>`<option value="${esc(t.id)}">${esc(t.title)}</option>`).join("");select.value=current;const task=activeRoomTask();const chat=$("chatView");if(chat){const color=task?.roomColor||"#b9965b";chat.style.setProperty("--room-accent",color);chat.style.setProperty("--room-glow",color+"33");chat.style.setProperty("--room-wash",color+"18");}const caption=$("chatRoomCaption");if(caption)caption.textContent=task?(data.projects.find(p=>p.id===task.projectId)?.name||"タスク専用ルーム")+" · 専用の会話と記憶":"共通の会話 · タスクを選ぶと専用ルームに切り替わります";}
  $("chatRoomSelect").addEventListener("change",e=>selectRoom(e.target.value));
  function renderChat(){
    renderRoomSelector();
    const root=$("chatMessages");if(!root)return;
    const messages=activeMessages();
    if(!messages.length){
      const task=activeRoomTask();
      root.innerHTML=task
        ? `<div class="chat-empty"><b>${esc(task.title)}の部屋へようこそ。</b><p>このタスク専用の会話です。背景・会話履歴・部屋の記憶は、ほかのタスクとは分けて保存されます。</p></div>`
        : '<div class="chat-empty"><b>ここが、私たちの会話の場所。</b><p>下の入力欄から話しかけてね。設定でWorkerのURLを登録し、専用パスフレーズでログインするとAIチャットが使えるよ。</p></div>';
      return;
    }
    root.innerHTML=messages.map(m=>'<div class="chat-message '+(m.role==="user"?"user":"assistant")+'"><span class="chat-role">'+(m.role==="user"?"しょうたクン":"CLAIRE")+'</span><div class="chat-bubble">'+esc(m.content).replace(/\\n/g,"<br>")+'</div><time>'+esc(new Date(m.createdAt).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}))+'</time></div>').join("");
    root.scrollTop=root.scrollHeight;
  }
  function setChatNotice(message,error=false){const n=$("chatNotice");if(n){n.textContent=message;n.classList.toggle("error",error);}}
  function initChatSettings(){
    const c=getChatConfig();if($("chatEndpoint"))$("chatEndpoint").value=c.endpoint||"";
    if($("chatConfigStatus"))$("chatConfigStatus").textContent=hasWorkerEndpoint()?"WorkerのURLを保存済みです。本人認証を行ってください。":"未設定。WorkerのURLを登録してください。";
    const badge=$("chatSettingsStatus");if(badge){badge.textContent=hasWorkerEndpoint()?"接続先を登録済み":"未接続";badge.classList.toggle("pending",!hasWorkerEndpoint());}
    updateAuthUI();renderChat();
  }
  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const endpoint=getChatConfig().endpoint,password=$("authPassword").value;
    if(!endpoint){updateAuthUI("先にWorkerのURLを保存してください。");return;}
    if(password.length<16){updateAuthUI("専用パスフレーズは16文字以上にしてください。");return;}
    const button=e.submitter||$("authForm").querySelector('button[type="submit"]');
    if(button){button.disabled=true;button.textContent="認証中…";}
    updateAuthUI("Workerで本人確認をしています…");
    try{
      const response=await fetch(endpoint+"/auth/login",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.token)throw new Error(result.error||"HTTP "+response.status);
      setAuthSession({token:result.token,expiresAt:result.expiresAt});
      loadHealthFromCloud(true);
      $("authPassword").value="";
      updateAuthUI("ログインしました。有効期限："+new Date(result.expiresAt).toLocaleString("ja-JP"));
      notify("クレアへのログインが完了したよ");
    }catch(error){updateAuthUI("ログインできませんでした："+error.message);}
    finally{if(button){button.disabled=false;button.textContent="ログイン";}}
  });
  $("logoutBtn").addEventListener("click",()=>{clearAuthSession();updateAuthUI("ログアウトしました。");notify("ログアウトしたよ");});
  $("chatForm").addEventListener("submit",async e=>{
    e.preventDefault();if(chatBusy)return;
    const text=$("chatInput").value.trim();if(!text)return;
    if(!hasWorkerEndpoint()){setChatNotice("先に「設定」からWorkerのURLを登録してね。",true);return;}
    if(!getAuthToken()){setChatNotice("先に設定画面で専用パスフレーズを使ってログインしてね。",true);return;}
    const config=getChatConfig();
    const roomTask=activeRoomTask();const roomMessages=roomTask?roomTask.chatMessages:data.chatMessages;roomMessages.push({role:"user",content:text,createdAt:new Date().toISOString()});$("chatInput").value="";save();renderChat();
    chatBusy=true;$("chatSend").disabled=true;$("chatSend").textContent="送信中…";setChatNotice("クレアが考えています…");
    try{
      const history=roomMessages.slice(-20).map(m=>({role:m.role,content:m.content}));
      const project=roomTask?data.projects.find(p=>p.id===roomTask.projectId):null;
      const memoryContext=data.memoryContextEnabled===false?[]:(data.memories||[]).filter(m=>m.confirmed===true&&typeof m.title==="string"&&typeof m.content==="string"&&(!m.projectId||m.projectId===roomTask?.projectId)).sort((x,y)=>Number(y.importance||3)-Number(x.importance||3)||String(y.updatedAt||"").localeCompare(String(x.updatedAt||""))).slice(0,10).map(m=>({category:m.category,title:m.title,content:m.content}));
      const roomContext=roomTask?{taskTitle:roomTask.title,taskDescription:roomTask.description||"",taskNotes:roomTask.notes||"",nextAction:roomTask.nextAction||"",projectName:project?.name||"",projectDescription:project?.description||"",roomMemory:roomTask.roomMemory||""}:null;
      const response=await fetch(config.endpoint+"/chat",{method:"POST",credentials:"omit",headers:authHeaders({"Content-Type":"text/plain;charset=UTF-8"}),body:JSON.stringify({messages:history,memoryContext,roomContext})});
      const result=await response.json().catch(()=>({}));
      if(response.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました。もう一度ログインしてください。");}
      if(!response.ok)throw new Error(result.error||"サーバーからエラーが返されました ("+response.status+")");
      if(typeof result.reply!=="string"||!result.reply.trim())throw new Error("応答が空でした。もう一度試してね。");
      roomMessages.push({role:"assistant",content:result.reply,createdAt:new Date().toISOString()});save();renderChat();setChatNotice("クレアから返信が届きました。");
    }catch(err){setChatNotice("送信できませんでした："+err.message+"。入力内容は履歴に残しています。",true);}
    finally{chatBusy=false;$("chatSend").disabled=false;$("chatSend").textContent="送信";}
  });
  $("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}});
  $("clearChat").addEventListener("click",()=>{if(confirm("現在選択中の部屋の会話履歴を削除しますか？")){const task=activeRoomTask();if(task)task.chatMessages=[];else data.chatMessages=[];save();renderChat();setChatNotice("この部屋の会話履歴を削除しました。");}});
  $("chatConfigForm").addEventListener("submit",e=>{
    e.preventDefault();const endpoint=$("chatEndpoint").value.trim().replace(/\/$/,"");
    if(!/^https:\/\//.test(endpoint)){$("chatConfigStatus").textContent="HTTPSのWorker URLを入力してください。";return;}
    saveChatConfig({endpoint});$("chatConfigStatus").textContent="接続先をこの端末に保存しました。次に専用パスフレーズでログインしてください。";setChatNotice("接続先を保存しました。");
    const badge=$("chatSettingsStatus");if(badge){badge.textContent="接続先を登録済み";badge.classList.remove("pending");}
  });
  $("testChatConnection").addEventListener("click",async()=>{
    const c=getChatConfig();if(!c.endpoint){$("chatConfigStatus").textContent="先にWorkerのURLを保存してください。";return;}
    $("chatConfigStatus").textContent="Workerへの接続を確認しています…";
    try{
      const health=await fetch(c.endpoint+"/health",{credentials:"omit"});
      const healthData=await health.json().catch(()=>({}));
      if(!health.ok||!healthData.ok)throw new Error(healthData.error||"HTTP "+health.status);
      if(!getAuthToken()){$("chatConfigStatus").textContent="Workerに接続できました。専用パスフレーズでログインしてください。";return;}
      const verify=await fetch(c.endpoint+"/auth/verify",{headers:authHeaders(),credentials:"omit"});
      const result=await verify.json().catch(()=>({}));
      if(!verify.ok||!result.authenticated){clearAuthSession();throw new Error(result.error||"認証の有効期限が切れています。再ログインしてください。");}
      $("chatConfigStatus").textContent="接続成功。Workerと本人認証の両方を確認しました。";
    }catch(err){$("chatConfigStatus").textContent="接続できませんでした："+err.message;}
  });
  async function syncTodoist(options={}) {
    const button=$("syncTodoistBtn"),message=$("todoistSyncMessage"),status=$("todoistStatus");
    const endpoint=getChatConfig().endpoint;
    if(!endpoint){message.textContent="先にWorkerのURLを設定してください。";return;}
    if(!getAuthToken()){message.textContent="先に設定画面で専用パスフレーズを使ってログインしてください。";return;}
    if(button){button.disabled=true;button.textContent="同期中…";}if(message)message.textContent="Todoistからプロジェクトと未完了タスクを取得しています…";
    try{
      const response=await fetch(endpoint+"/todoist/snapshot",{headers:authHeaders(),credentials:"omit"});
      const snapshot=await response.json().catch(()=>({}));
      if(response.status===401){clearAuthSession();throw new Error("ログインの有効期限が切れました。再ログインしてください。");}
      if(!response.ok||!snapshot.connected)throw new Error(snapshot.error||"HTTP "+response.status);
      const projectMap=new Map();
      for(const remote of snapshot.projects||[]){
        let local=data.projects.find(p=>p.externalId===remote.id)||data.projects.find(p=>p.name===remote.name);
        if(!local){local={id:"todoist-project-"+remote.id,name:remote.name,description:remote.description||"",externalId:remote.id,source:"todoist"};data.projects.push(local);}
        else{local.externalId=remote.id;local.source=local.source||"todoist";if(!local.description&&remote.description)local.description=remote.description;}
        projectMap.set(remote.id,local.id);
      }
      let added=0,updated=0;
      for(const remote of snapshot.tasks||[]){
        const projectId=projectMap.get(remote.project_id)||null;
        let local=data.tasks.find(t=>t.externalId===remote.id);
        if(!local)local=data.tasks.find(t=>!t.externalId&&t.title===remote.content&&t.projectId===projectId);
        const priority=remote.priority>=3?1:remote.priority===2?2:3;
        if(!local){local={id:"todoist-task-"+remote.id,title:remote.content,priority,projectId,description:remote.description||"",notes:"",steps:[],progress:0,nextAction:"",done:false,createdAt:remote.updated_at||new Date().toISOString(),source:"todoist",externalId:remote.id};data.tasks.push(local);added++;}
        else{Object.assign(local,{externalId:remote.id,source:"todoist",title:remote.content,priority,projectId,description:remote.description||local.description||"",dueDate:remote.due_date||local.dueDate||"",updatedAt:remote.updated_at||local.updatedAt});updated++;}
      }
      data.todoistSync={fetchedAt:snapshot.fetchedAt||new Date().toISOString(),taskCount:(snapshot.tasks||[]).length,projectCount:(snapshot.projects||[]).length};
      save();status.textContent="接続済み";status.classList.remove("pending");
      $("todoistSyncStatus").textContent="最終同期："+new Date(data.todoistSync.fetchedAt).toLocaleString("ja-JP");
      message.textContent="同期完了。新規 "+added+" 件・更新 "+updated+" 件。既存の端末内タスクは保持しています。";
      if(!options.silent)notify("Todoistの同期が完了したよ");
    }catch(error){if(status){status.textContent="接続エラー";status.classList.add("pending");}if(message)message.textContent="同期できませんでした："+error.message;if(options.silent)throw error;}
    finally{if(button){button.disabled=false;button.textContent="Todoistと同期";}}
  }
  $("syncTodoistBtn").addEventListener("click",syncTodoist);
  $("saveCalendarClientId").addEventListener("click",()=>{const value=$("calendarClientId").value.trim();if(!value.endsWith(".apps.googleusercontent.com")){$("calendarSyncStatus").textContent="Google OAuthクライアントIDの形式を確認してください。";return;}localStorage.setItem(CALENDAR_CLIENT_KEY,value);$("calendarSyncStatus").textContent="クライアントIDをこの端末に保存しました。Googleカレンダーに接続できます。";});
  $("connectGoogleCalendar").addEventListener("click",connectGoogleCalendar);
  initCalendarSettings();initChatSettings();initKnowledgeSettings();initHealthCloudSettings();$("gourmetDate").value=localDateKey();renderTopics();renderCalendarEvents();renderGourmet();
  consumeHealthShortcutHandoff().catch(error=>{history.replaceState(null,"",location.pathname+location.search);alert("ショートカットからワークアウトを受け取れませんでした："+error.message);});


  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();