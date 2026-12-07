/* Shared, presentation-only building blocks for the unified project workspace. */
(()=>{
 const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const icon=name=>`<svg aria-hidden="true"><use href="#${safe(name)}"/></svg>`;
 function modeSwitch({mode='task',attribute='data-project-workspace-view',extra='',label='项目工作区视图'}={}){
  const button=(value,name,iconName)=>`<button class="workspace-view-button" type="button" ${attribute}="${value}" aria-label="查看${name}" title="${name}" aria-pressed="${mode===value}">${icon(iconName)}<span class="workspace-view-label" aria-hidden="true">${name}</span></button>`;
  return `<div class="project-workspace-state-switch project-workspace-view-switch workspace-view-switch ${safe(extra)}" role="group" aria-label="${safe(label)}">${button('task','工作台','workspace')}${button('flow','项目流程','flow')}</div>`;
 }
 function breadcrumb(text){return `<div class="workspace-chat-breadcrumb">${icon('todo-dialogue')}<span>${safe(text||'项目工作区')}</span>${icon('chevron')}</div>`}
 function resizer({className='research-resizer',label='调整 AI 对话区域宽度',value}={}){
  const now=Number.isFinite(Number(value))?` aria-valuenow="${Math.round(Number(value))}"`:'';
  return `<div class="workspace-column-resizer ${safe(className)}" data-workspace-resizer tabindex="0" role="separator" aria-label="${safe(label)}" aria-orientation="vertical" aria-valuemin="240" aria-valuemax="1600"${now}></div>`;
 }
 function conversationToggle(){
  return `<button type="button" class="workspace-conversation-toggle" data-workspace-conversation-toggle aria-expanded="true" aria-label="收起项目内对话" title="收起项目内对话">${icon('todo-dialogue')}<span class="workspace-conversation-state" aria-hidden="true"></span></button>`;
 }
 function conversationRail({rows=[],currentId='',footerLabel='当前工作包',footerValue='',staticMode=false,title}={}){
  const projectTitle=title||(typeof ProjectStore!=='undefined'?ProjectStore.active?.()?.name:'')||'项目内对话';
  const orderedRows=[...rows.filter(row=>row.id==='project'),...rows.filter(row=>row.id!=='project')];
  const renderRow=row=>`<button type="button"${row.id==='project'?' class="workspace-project-chief"':''}${staticMode?'':` data-conversation-select="${safe(row.id)}"`} data-conversation-key="${safe([row.name,row.meta,row.id,...(row.searchTerms||[])].join(' ').toLowerCase())}" aria-current="${row.id===currentId}">${icon(row.id==='project'?'spark':row.icon||'todo-dialogue')}<span><strong>${safe(row.id==='project'?'SuperAgent项目总工':row.name)}</strong>${row.id==='project'?'':`<small>${safe(row.meta||'')}</small>`}</span></button>`;
  const chief=orderedRows.filter(row=>row.id==='project').map(renderRow).join(''),items=orderedRows.filter(row=>row.id!=='project').map(renderRow).join('');
  const actions=staticMode?'':`<div class="workspace-conversation-actions"><button type="button" class="workspace-new-conversation" data-conversation-new>${icon('edit')}<span>新建对话</span></button><button type="button" class="workspace-search-toggle" data-conversation-search-toggle aria-expanded="false" aria-label="搜索历史对话" title="搜索历史对话">${icon('asset-search-icon')}</button></div><label class="workspace-conversation-search" hidden>${icon('asset-search-icon')}<input type="search" data-conversation-search aria-label="搜索项目内对话" placeholder="搜索对话、Agent 或编号"><button type="button" data-conversation-search-close aria-label="关闭搜索" title="关闭搜索">×</button></label>`;
  return `<aside class="workspace-conversation-rail${staticMode?' workspace-conversation-rail-static':''}" aria-label="项目内对话"><header><strong class="workspace-project-current">${icon('todo-dialogue')}<span title="${safe(projectTitle)}">${safe(projectTitle)}</span></strong><button type="button" class="icon-btn" data-conversation-rail-toggle aria-label="关闭项目内对话" title="关闭项目内对话">${icon('chevron')}</button></header>${actions}${chief}<nav aria-label="全部项目对话">${items}<p class="workspace-conversation-empty" data-conversation-empty hidden>没有匹配的对话</p></nav><footer><span>${safe(footerLabel)}</span><strong>${safe(footerValue)}</strong></footer></aside>`;
 }
 function bindConversationSearch(root=document,{onNew}={}){
  root.querySelectorAll('.workspace-conversation-rail').forEach(rail=>{const input=rail.querySelector('[data-conversation-search]'),panel=input?.closest('.workspace-conversation-search'),toggle=rail.querySelector('[data-conversation-search-toggle]'),close=rail.querySelector('[data-conversation-search-close]'),empty=rail.querySelector('[data-conversation-empty]'),create=rail.querySelector('[data-conversation-new]');if(!input||input.dataset.bound)return;input.dataset.bound='true';const apply=()=>{const query=input.value.trim().toLowerCase(),buttons=[...rail.querySelectorAll('[data-conversation-key]')];buttons.forEach(button=>button.hidden=!!query&&!button.dataset.conversationKey.includes(query));empty.hidden=buttons.some(button=>!button.hidden)};const setSearch=open=>{panel.hidden=!open;rail.classList.toggle('is-searching',open);toggle.setAttribute('aria-expanded',String(open));if(open)requestAnimationFrame(()=>input.focus());else{input.value='';apply();toggle.focus()}};input.oninput=apply;input.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();setSearch(false)}};toggle.onclick=()=>setSearch(true);close.onclick=()=>setSearch(false);create.onclick=()=>typeof onNew==='function'?onNew():document.dispatchEvent(new CustomEvent('synmat:new-flow-conversation'));apply()});
 }
 window.ProjectWorkspaceComponents={safe,icon,modeSwitch,breadcrumb,resizer,conversationToggle,conversationRail,bindConversationSearch};
})();
