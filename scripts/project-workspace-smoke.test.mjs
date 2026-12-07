import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import vm from 'node:vm';
import {projectRoot} from './dev-server.mjs';

const web=resolve(projectRoot,'apps/web');
const source=path=>readFile(resolve(web,path),'utf8');

function workspaceRuntime({viewport=1280,conversationCollapsed=false}={}){
 const stored=new Map(),listeners=new Map(),classes=new Set(),style=new Map(),dispatched=[];
 if(conversationCollapsed)stored.set('synmat-workspace-conversations-collapsed','1');
 const breadcrumb={textContent:'研发 / 路线筛选 / 计算模拟'};
 const renderedBreadcrumb={textContent:''},resizer={attributes:{},setAttribute(name,value){this.attributes[name]=value}};
 const classList={add:name=>classes.add(name),remove:name=>classes.delete(name),toggle(name,force){const next=force??!classes.has(name);if(next)classes.add(name);else classes.delete(name);return next},contains:name=>classes.has(name)};
 const document={
  documentElement:{style:{setProperty:(name,value)=>style.set(name,value)}},body:{classList,matches:()=>true},
  querySelector(selector){if(selector==='.breadcrumbs strong')return breadcrumb;if(selector==='.app')return {getBoundingClientRect:()=>({width:viewport-70})};return null},
  querySelectorAll(selector){if(selector==='.workspace-chat-breadcrumb span')return [renderedBreadcrumb];if(selector==='[data-workspace-resizer]')return [resizer];return []},
  addEventListener(type,handler){listeners.set(type,handler)},dispatchEvent(event){dispatched.push(event);listeners.get(event.type)?.(event)}
 };
 const location={hash:'#workspace/task',pathname:'/',search:''};
 const history={replaceState(_state,_title,url){location.hash=url.includes('#')?url.slice(url.indexOf('#')):''}};
 class MutationObserver{constructor(callback){this.callback=callback}observe(){}}
 class CustomEvent{constructor(type,options={}){this.type=type;this.detail=options.detail}}
 class Event{constructor(type){this.type=type}}
 const mediaListeners=[];
 const context={document,location,history,localStorage:{getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,String(value))},MutationObserver,CustomEvent,Event,console,matchMedia:query=>({media:query,matches:viewport<=740,addEventListener(type,handler){if(type==='change')mediaListeners.push(handler)}})};
 context.window=context;context.window.addEventListener=()=>{};context.window.removeEventListener=()=>{};context.window.dispatchEvent=()=>{};
 vm.createContext(context);
 return {context,stored,classes,style,breadcrumb,renderedBreadcrumb,resizer,mediaListeners,dispatched};
}

test('workspace scripts load before their consumers and conversations own the active view',async()=>{
 const html=await source('index.html');
 assert.match(html,/<symbol id="workspace"/);
 assert.match(html,/data-nav="任务"><svg><use href="#workspace"/);
 assert.match(html,/data-nav="实验"><svg><use href="#flask"/);
 const components='/src/features/workflow/project-workspace-components.js',controller='/src/features/workflow/project-workspace-controller.js',consumer='/src/features/workflow/research.js';
 assert(html.indexOf(components)>0&&html.indexOf(controller)>html.indexOf(components)&&html.indexOf(consumer)>html.indexOf(controller));
 const runtime=workspaceRuntime();
 vm.runInContext(await source('src/features/workflow/project-workspace-components.js'),runtime.context);
 const toggle=runtime.context.ProjectWorkspaceComponents.conversationToggle();
 assert.match(toggle,/data-workspace-conversation-toggle/);assert.match(toggle,/aria-expanded="true"/);assert.match(toggle,/workspace-conversation-state/);
 const research=await source('src/features/workflow/research.js');
 const researchCss=await source('src/styles/research.css');
 assert.doesNotMatch(research,/workspaceView='canvas'/);assert.doesNotMatch(research,/data-workbench-view/);
 assert.match(research,/本对话产生的资产/);assert.doesNotMatch(research,/function overview\(\)\{[^\n]*UnifiedTasks\.render/);
 assert.match(research,/function ensureConversationDemoAsset\(\)/);
 assert.match(research,/function pendingConversationUpload\(\)/);
 assert.match(research,/function conversationUploads\(\)/);
 assert.match(research,/function conversationAssetSource\(name\)/);
 assert.match(research,/data-upload-conversation-asset/);
 assert.match(research,/function importResearchFiles\(fileList,attach=false\)/);
 assert.match(researchCss,/\.research-asset-pending/);
 assert.match(researchCss,/\.research-pending-upload/);
 assert.match(research,/row\.ondblclick/);assert.match(research,/row\.onkeydown/);
 assert.doesNotMatch(research,/data-dock="(?:assets|todos)"/);
 assert.match(research,/closest\('\.research-dock,\[data-add="assets"\]'\)/);
 assert.match(research,/class="research-tab-label"/);assert.match(research,/class="research-tab-close"/);
 assert.match(research,/class="research-agent-name"/);assert.match(research,/class="research-task-name"/);
 assert.doesNotMatch(research,/workspaceSwitcherMarkup/);
 assert.doesNotMatch(research,/data-project-workspace-view/);
 assert.match(research,/id==='workspace'\|\|id===stageConversationId\(\)/);
 assert.match(research,/synmat:open-project-flow-context/);
});

test('only the protected example project receives a replayable page tour',async()=>{
 const html=await source('index.html'),tour=await source('src/features/demo-guide/page-tour.js'),guide=await source('src/features/demo-guide/demo-guide.js'),css=await source('src/styles/page-tour.css');
 assert.match(html,/features\/demo-guide\/page-tour\.js/);assert(html.indexOf('demo-guide.js')<html.indexOf('page-tour.js'));
 assert.match(tour,/synmat-page-tour-v1:/);assert.match(tour,/item\.protected===true/);assert.doesNotMatch(tour,/item\.scenario==='guided-demo'\|\|item\.protected/);assert.match(tour,/const shownProjects=new Set\(\)/);assert.match(tour,/shownProjects\.has\(key\)/);assert.doesNotMatch(tour,/localStorage\.getItem\(storageKey\(\)\)===['"]done['"]/);assert.doesNotMatch(tour,/localStorage\.setItem\(storageKey\(\),['"]done['"]\)/);assert.match(tour,/synmat:project-registry-updated/);assert.match(tour,/data-tour-back/);assert.match(tour,/data-tour-next/);assert.match(tour,/event\.key==='Escape'/);assert.match(tour,/event\.key==='ArrowRight'/);
 assert.match(tour,/最左侧是主菜单栏/);assert.match(tour,/conversationToggle/);assert.match(tour,/切换项目内对话列表/);assert.match(tour,/Agent对话栏，不同任务会有不同类型的Agent接受任务，完成工作/);assert.match(tour,/工作预览区，展示任务或者预览文件/);assert.doesNotMatch(tour,/工作台与项目流程间切换/);assert.match(guide,/data-guide-tour/);assert.match(guide,/activeProject\?\.protected!==true/);assert.match(guide,/synmat:start-page-tour/);
 for(const id of ['tabs','flow-topbar','flow-levels','flow-canvas','flow-input','flow-output','flow-double-click','agent-palette'])assert.match(tour,new RegExp(`id:'${id}'`));
 assert.match(tour,/ensureWorkspace\('flow','stages'\)/);assert.match(tour,/ensureWorkspace\('flow','packages'\)/);assert.match(tour,/ensureWorkspace\('flow','internal'\)/);
 assert.match(tour,/level==='internal'.*dataset\.hierarchyLevel==='packages'/);assert.match(tour,/!\/计算模拟\/\.test/);
 assert.match(tour,/阶段导航，单击节点进入，双击向上返回/);assert.match(tour,/项目流程画布，自由管理流程，安排Agent或人工完成的任务/);assert.match(tour,/双击节点进入下一层/);assert.match(tour,/把Agent拖到画布上，创建Agent任务/);assert.match(tour,/演示说明，正式系统会优化为新手引导/);
 assert(tour.indexOf("id:'flow-topbar'")<tour.indexOf("id:'flow-levels'"));assert(tour.indexOf("id:'flow-levels'")<tour.indexOf("id:'flow-canvas'"));assert(tour.indexOf("id:'flow-canvas'")<tour.indexOf("id:'flow-input'"));assert(tour.indexOf("id:'flow-input'")<tour.indexOf("id:'flow-double-click'"));assert(tour.indexOf("id:'flow-double-click'")<tour.indexOf("id:'flow-output'"));assert(tour.indexOf("id:'flow-output'")<tour.indexOf("id:'agent-palette'"));
 assert.match(css,/\.page-tour__mask/);assert.match(css,/\.page-tour__spotlight/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test('project overview includes a management goal timeline with an explicit demo metric',async()=>{
 const page=await source('src/features/project-overview/page.js');
 const css=await source('src/styles/project-overview.css');
 assert.match(page,/function managementGoalMarkup\(\)/);
 assert.match(page,/核心指标达成路径/);
 assert.match(page,/管理层汇报示例 · 材料热传导率/);
 assert.match(page,/目标达成度/);
 assert.match(page,/ov-goal-chart-desc/);
 assert.match(page,/基础树脂体系/);
 assert.match(page,/高导热填料分散方案/);
 assert.match(page,/界面偶联协同方案/);
 assert.match(page,/梯度导热网络方案/);
 assert.match(page,/树脂连续相/);
 assert.match(page,/片层填料均匀分散/);
 assert.match(page,/class="ov-goal-motif/);
 assert.match(page,/结构图用于汇报表达/);
 assert.match(page,/ov-goal-axis-date/);
 assert.match(page,/平滑曲线表示指标变化趋势/);
 assert.match(page,/方案标签对应真实数据点/);
 assert.match(css,/\.ov-management-goal/);
 assert.match(css,/\.ov-goal-solution-name/);
 assert.match(css,/\.ov-goal-axis-date/);
 assert.match(css,/@media\(max-width:760px\)\{\.ov-management-goal-head/);
});

test('workspace controller switches routes, synchronizes breadcrumbs and persists wide chat widths',async()=>{
 const runtime=workspaceRuntime();
 vm.runInContext(await source('src/features/workflow/project-workspace-components.js'),runtime.context);
 vm.runInContext(await source('src/features/workflow/project-workspace-controller.js'),runtime.context);
 const controller=runtime.context.ProjectWorkspaceController;
 controller.activate('flow');
 assert.equal(runtime.context.location.hash,'#workspace/flow');assert(runtime.classes.has('workspace-flow-state'));
 controller.setBreadcrumb('项目流程 / 研发');
 assert.equal(runtime.breadcrumb.textContent,'项目流程 / 研发');assert.equal(runtime.renderedBreadcrumb.textContent,'项目流程 / 研发');
 assert.equal(controller.setChatWidth(1400),1400);assert.equal(runtime.style.get('--workspace-chat-width'),'1400px');assert.equal(runtime.stored.get('synmat-workspace-chat-width'),'1400');assert.equal(runtime.resizer.attributes['aria-valuenow'],'1400');
 const widthEvent=runtime.dispatched.find(event=>event.type==='synmat:workspace-width-change');assert.equal(widthEvent.detail.width,1400);assert.equal(widthEvent.detail.reason,'programmatic');
 assert.equal(controller.setChatWidth(9999),1600);assert.equal(controller.resetChatWidth(),360);
 const conversationFirst=controller.emphasizeTaskContent(false),documentFirst=controller.emphasizeTaskContent(true);
 assert(conversationFirst>documentFirst);assert(runtime.classes.has('workspace-document-open'));
 assert.equal(controller.balanceFlowColumns(),493);assert(!runtime.classes.has('workspace-document-open'));
 const balanceEvent=runtime.dispatched.findLast(event=>event.type==='synmat:workspace-width-change');assert.equal(balanceEvent.detail.reason,'flow-balance');
});

test('conversation layout has one controller-owned state at 714px, 740px and 1000px',async()=>{
 for(const viewport of [714,740,1000]){
  const runtime=workspaceRuntime({viewport});
  vm.runInContext(await source('src/features/workflow/project-workspace-components.js'),runtime.context);
  vm.runInContext(await source('src/features/workflow/project-workspace-controller.js'),runtime.context);
  const controller=runtime.context.ProjectWorkspaceController,compact=viewport<=740;
  assert.equal(controller.conversationState().viewportForced,compact,viewport+'px forced state');
  assert.equal(controller.conversationState().effectiveCollapsed,compact,viewport+'px effective state');
  assert.equal(runtime.classes.has('workspace-conversations-collapsed'),compact,viewport+'px body state');
  if(compact){controller.setConversationsCollapsed(false);assert.equal(controller.conversationState().overlayOpen,true,viewport+'px overlay opens');assert(runtime.classes.has('workspace-conversations-overlay-open'));controller.setConversationsCollapsed(true);assert.equal(controller.conversationState().overlayOpen,false,viewport+'px overlay closes')}
  else{controller.setConversationsCollapsed(true);assert(runtime.classes.has('workspace-conversations-collapsed'));assert.equal(runtime.stored.get('synmat-workspace-conversations-collapsed'),'1');controller.setConversationsCollapsed(false);assert(!runtime.classes.has('workspace-conversations-collapsed'))}
  const expectedBalance=Math.max(240,Math.min(1600,((viewport-70)-(compact?0:216)-8)/2));
  assert.equal(controller.balanceFlowColumns(),expectedBalance,viewport+'px flow columns balance');
 }
});

test('workspace shell CSS keeps task breadcrumbs in the AI rail and uses shared columns',async()=>{
 const css=await source('src/styles/workspace-shell.css');
 assert.match(css,/body\.workspace-conversations-collapsed\{--workspace-conversation-width:0px\}/);
 assert.match(css,/grid-template-columns:var\(--workspace-conversation-width\) var\(--workspace-chat-width\)/);
 assert.match(css,/body\.task-workspace-active \.topbar\{display:none\}/);
 assert.match(css,/body\.task-workspace-active \.workspace-chat-breadcrumb/);
 assert.match(css,/\.research-tab-label\{min-width:0;overflow:hidden;text-overflow:ellipsis/);
 assert.match(css,/\.research-tab\.is-active/);
 assert.match(css,/\.research-task-name\{min-width:0;overflow:hidden;text-overflow:ellipsis/);
 assert.match(css,/#research-reset\{flex:0 0 30px/);
 assert.match(css,/\.workspace-column-resizer/);
 assert.match(css,/\.workspace-column-resizer:before\{[^}]*width:1px/);
 assert.match(css,/\.workspace-conversation-toggle\.is-expanded/);
 assert.doesNotMatch(css,/\.workspace-conversation-flyout/);
 assert.match(css,/\.workspace-conversation-peek\.is-open/);
 assert.match(css,/workspace-conversations-overlay-open\.task-workspace-active \.workspace-conversation-rail/);
 assert.doesNotMatch(css,/@media\(max-width:740px\)[\s\S]*?task-workspace-active \.workspace-conversation-rail\{display:none\}/);
 assert.match(css,/body\.workspace-nav-collapsed \.sidebar\{width:70px/);
 assert.match(css,/\[data-sidebar-tooltip\]::after/);
 assert.match(css,/:focus-visible::after/);
 const shell=await source('src/features/workflow/workspace-shell.js');
 const html=await source('index.html');
 assert.match(html,/<body class="workspace-nav-collapsed">/);
 assert.match(shell,/document\.body\.classList\.add\('workspace-nav-collapsed'\)/);
 assert.match(shell,/dataset\.sidebarTooltip/);
 assert.doesNotMatch(shell,/workspace-nav-collapse-arrow|class="workspace-nav-collapse"/);
 assert.doesNotMatch(css,/\.workspace-nav-collapse\{/);
});

test('entering the task workspace restores selection or resolves the first active package',async()=>{
 const shell=await source('src/features/workflow/workspace-shell.js');
 const page=await source('src/features/projects/page.js');
 const flow=await source('src/features/research-flow/page.js');
 assert.match(page,/entry==='project-workbench'.*location\.hash==='#workspace\/task'.*preferInProgress:false/);
 assert.match(page,/ProjectWorkspaceShell\?\.openPrimaryTaskWorkspace\(project,\{preferInProgress\}\)/);
 assert.match(shell,/function|const normalizeLegacyTaskRoute/);
 assert.match(shell,/location\.hash!==['"]#task['"]/);
 assert.match(shell,/project\?\.lastRoute===['"]#workspace\/flow['"]/);
 assert.match(shell,/typeof ProjectStore!==['"]undefined['"]\?ProjectStore:null/);
 assert.match(shell,/synmat:open-project-flow-context/);
 assert.match(shell,/synmat:request-primary-task-workspace/);
 assert.match(shell,/preferInProgress=true/);
 assert.match(shell,/restorePrimaryTaskWorkspace=.*preferInProgress:false/);
 assert.doesNotMatch(shell,/if\(!resolved\)document\.dispatchEvent\(new CustomEvent\('synmat:task-workspace-visible'/);
 assert.match(shell,/openPrimaryTaskWorkspace/);
 assert.match(shell,/addEventListener\('popstate',normalizeLegacyTaskRoute\)/);
 assert.match(shell,/addEventListener\('hashchange',normalizeLegacyTaskRoute\)/);
 assert.match(shell,/!location\.hash\)history\.replaceState\(null,''.*#projects/);
 assert.doesNotMatch(shell,/!location\.hash\)queueMicrotask\(restorePrimaryTaskWorkspace\)/);
 assert.match(flow,/ProjectStore\.setLastRoute\('#workspace\/flow'\)/);
 assert.match(flow,/ProjectWorkspaceEntryModel\.resolve/);
 assert.match(flow,/addEventListener\('synmat:request-primary-task-workspace'/);
 assert.match(page,/event\?\.isTrusted/);
 assert.match(page,/location\.hash===['"]#workspace\/task['"].*preferInProgress:false/);
 const runtime={};vm.createContext(runtime);vm.runInContext(await source('src/features/workflow/project-workspace-entry-model.js'),runtime);
 const views={项目立项:{tasks:[{id:'P1',name:'立项材料准备'},{id:'P2',name:'组织立项审批'}]},研发:{tasks:[{id:'SIM',name:'计算模拟'}]},量产:{tasks:[]}};
 const statuses={'项目立项/P1':'进行中','项目立项/P2':'待开始','研发/SIM':'进行中'};
 const options={phase:'研发',nodeId:'',getStatus:(phase,node)=>statuses[phase+'/'+node.id]};
 const first=vm.runInContext('ProjectWorkspaceEntryModel',runtime).resolve(views,options);
 assert.equal(first.phase,'项目立项');assert.equal(first.node.id,'P1');
 const selected=vm.runInContext('ProjectWorkspaceEntryModel',runtime).resolve(views,{...options,nodeId:'SIM'});
 assert.equal(selected.phase,'研发');assert.equal(selected.node.id,'SIM');
 const menuEntry=vm.runInContext('ProjectWorkspaceEntryModel',runtime).resolve(views,{...options,nodeId:'SIM',preferInProgress:true});
 assert.equal(menuEntry.phase,'项目立项');assert.equal(menuEntry.node.id,'P1');
 statuses['项目立项/P1']='已完成';delete statuses['研发/SIM'];
 const fallback=vm.runInContext('ProjectWorkspaceEntryModel',runtime).resolve(views,options);
 assert.equal(fallback.node.id,'P2');
});

test('project flow V3 reuses the conversation shell and one topbar across every depth',async()=>{
 const page=await source('src/features/research-flow/page.js');
 const hierarchy=await source('src/features/research-flow/hierarchy-view.js');
 const canvas=await source('src/features/research-flow/canvas-view.js');
 const css=await source('src/styles/workspace-shell.css');
 const flowCss=await source('src/styles/project-flow-v3.css');
 assert.match(page,/ProjectWorkspaceComponents\.conversationRail/);
 assert.doesNotMatch(page,/enteringFlowFromTask/);
 assert.doesNotMatch(page,/ProjectWorkspaceController\.balanceFlowColumns\(\)/);
 assert.match(page,/flowConversationId/);
 assert.match(page,/mountFlowWorkspaceChat/);
 assert.match(page,/function flowDelegationMarkup\(row\)/);
 assert.match(page,/已调用/);
 assert.match(page,/未调用真实 Agent/);
 assert.match(page,/querySelector\('\.rf-chat-context'\)\?\.remove\(\)/);
 assert.match(page,/normalizeV3Navigation/);
 assert.match(hierarchy,/const activeId=ids\.length===1\?ids\[0\]:stageCurrentId/);
 assert.match(hierarchy,/if\(current\)button\.setAttribute\('aria-current','step'\);else button\.removeAttribute\('aria-current'\)/);
 assert.match(page,/v3Navigation\.level==='internal'&&!pack/);
 assert.match(canvas,/synmat:workspace-width-change/);
 assert.match(canvas,/workspaceFitFrame=requestAnimationFrame\(\(\)=>\{workspaceFitFrame=0;if\(!destroyed\)fit\(\)\}\)/);
 assert.match(page,/chatCollapsed=false/);
 assert.doesNotMatch(hierarchy,/pv3-workspace-switch/);
 assert.doesNotMatch(hierarchy,/data-project-workspace-view/);
 assert.doesNotMatch(hierarchy,/pv3-workspace-state-switch/);
 assert.match(css,/grid-template-columns:var\(--workspace-conversation-width\) var\(--workspace-chat-width\) var\(--workspace-divider\) minmax\(0,1fr\)!important/);
 assert.match(css,/workspace-conversations-overlay-open\.flow-canvas-active/);
 assert.match(css,/body\.flow-canvas-active \.topbar\{display:none\}/);
 assert.match(css,/\.workspace-view-button\[aria-pressed="true"\]/);
 assert.match(flowCss,/\.pv3-topbar:hover,\.pv3-topbar:focus-within/);
 assert.match(flowCss,/\.pv3-topbar \.workspace-view-label/);
 assert.doesNotMatch(flowCss,/data-hierarchy-level=internal\] \.pv3-topbar\{/);
 assert.match(hierarchy,/pv3-view-tabs workspace-view-switch/);
 assert.match(hierarchy,/class="workspace-view-button"/);
 assert.doesNotMatch(hierarchy,/pv3-routes|data-flow-route/);
 assert.doesNotMatch(flowCss,/\.pv3-routes/);
 assert.match(canvas,/querySelector\('\.research-panel-head,\.rf-copilot-heading'\)/);
 assert.match(canvas,/if\(agentHeader\)/);
});

test('calculation panels keep natural height and workbench chat keeps focus',async()=>{
 const css=await source('src/styles/workspace-shell.css');
 const workbench=await source('src/features/workflow/workbench.js');
 const research=await source('src/features/workflow/research.js');
 assert.match(css,/grid-auto-rows:max-content;align-content:start/);
 assert.match(css,/scroll-padding-block:12px 24px/);
 assert.match(workbench,/requestAnimationFrame\(\(\)=>\$\('#chat-input'\)\?\.focus\(\)\)/);
 assert.match(research,/event\.target\.matches\('\.research-composer'\)/);
 assert.match(research,/q\('#research-prompt'\)\?\.focus\(\{preventScroll:true\}\)/);
});

test('flow task handoff always re-enters the primary task workspace',async()=>{
 const page=await source('src/features/research-flow/page.js');
 const research=await source('src/features/workflow/research.js');
 assert.match(page,/close\(\{preserveRoute:true\}\);window\.ProjectWorkspace\?\.activate\('task'\)/);
 assert.match(page,/function close\(\{preserveRoute=false\}=\{\}\)/);
 assert.doesNotMatch(page,/ProjectWorkspace\?\.activate\('task'\);close\(\)/);
 assert.match(page,/classList\.remove\('assets-active','experiments-active','overview-active','projects-active','research-flow-active','flow-canvas-active','flow-v3-active'\)/);
 assert.match(page,/classList\.add\('task-workspace-active'\)/);
 assert.match(page,/openAction:previewType\?'special-preview':action==='file'\?'document':'conversation-assets'/);
 assert.match(page,/enterNodeWorkspace\(id,\{openAction:'conversation-assets'\}\)/);
 assert.match(research,/function openConversationAssets\(id\)\{previewMinimized=false;opened=\[assetsTab\];active=assetsTab/);
 assert.match(research,/flowWorkspace\.openAction==='conversation-assets'/);
});

test('P1T2 completes parallel TODOs without reopening the legacy flow drawer',async()=>{
 const lifecycle=await source('src/features/research-flow/demo-lifecycle.js');
 const research=await source('src/features/workflow/research.js');
 const page=await source('src/features/research-flow/page.js');
 const model=vm.runInNewContext(lifecycle+';DemoProjectLifecycle',{structuredClone}),node=model.initiationView().tasks.find(task=>task.id==='P1T2');
 const approval=model.initiationView().tasks.find(task=>task.id==='P1T3');
 assert.equal(node.workItemsMode,'parallel');
 assert.equal(approval.workItemsMode,'sequential');
 assert.deepEqual(Array.from(node.workItems,item=>item.id),['TODO-001','TODO-002']);
 assert.deepEqual(Array.from(approval.workItems,item=>item.id),['TODO-001']);
 assert.match(research,/parallel\|\|index===0\?'doing':'todo'/);
 assert.match(research,/initiationSequenceVersion:6/);
 assert.match(research,/defaultNodeCleanupVersion:1/);
 for(const id of ['TODO-001','TODO-004','TODO-005','TODO-007'])assert.match(research,new RegExp(`'${id}'`));
 assert.match(page,/FlowProgress\.ready\(generated/);
 assert.match(research,/sequence\.find\(item=>item\.id===conversationId\)/);
 assert.match(research,/id="complete-sequence-item">完成任务/);
 assert.match(research,/确认完成任务/);
 assert.match(research,/autoContinue:true/);
 assert.match(research,/flowWorkspace\.node\.workItems\?\.length&&todos\.length&&todos\.every\(todo=>todo\.done\)/);
 assert.match(page,/hasWorkItems=!!t\.workItems\?\.length/);
 assert.match(page,/!hasWorkItems&&taskStatus\(t\)!=='待开始'/);
});

test('research TODO completion stays in the unified workbench and synchronizes package progress',async()=>{
 const research=await source('src/features/workflow/research.js');
 const page=await source('src/features/research-flow/page.js');
 assert.match(research,/function guidedSequence\(\)\{return flowWorkspace&&flowWorkspace\.phase===phase/);
 assert.match(research,/syncTaskExecutionState\(\);const next=sequence\.find\(item=>!item\.done&&item\.status==='doing'\)/);
 assert.match(research,/if\(next\)\{switchTodoConversation\(next\.id\);return\}document\.dispatchEvent\(new CustomEvent\('synmat:request-flow-complete'/);
 assert.doesNotMatch(research,/if\(p==='研发'&&sub==='实施条件验证'\)return '已完成'/);
 assert.match(page,/const first=data\.tasks\.find\(node=>FlowProgress\.status\('研发',node,progress\.tasks\)==='进行中'\)\|\|data\.tasks\[0\]/);
});

test('task conversation heading combines Agent, TODO name and package reference',async()=>{
 const research=await source('src/features/workflow/research.js');
 assert.match(research,/selected=dialogueRow\(\),scope=conversationScope\(\),row=selected\|\|\(!scope&&firstActiveDialogue\(\)\)/);
 assert.match(research,/taskTitle=scope\?\.name\|\|\(row\?\(row\.name\|\|row\.text\|\|todoId\):''\)/);
 assert.match(research,/title=taskTitle\?agent\+' - '\+taskTitle:agent/);
 assert.match(research,/class="research-task-name"/);
 assert.match(research,/function firstActiveDialogue\(\)/);
 assert.match(research,/if\(flowWorkspace\?\.autoFocusFirstTask\)\{const first=firstActiveDialogue\(\);if\(first\)conversationId=first\.id/);
 assert.doesNotMatch(research,/class="research-session"/);
 assert.match(research,/packageId\+'-'\+todoId/);
 assert.match(research,/<small title=/);
});

test('stage package and task collaboration share the workbench with scoped assets',async()=>{
 const [research,hierarchy,flow,canvas]=await Promise.all([source('src/features/workflow/research.js'),source('src/features/research-flow/hierarchy-view.js'),source('src/features/research-flow/page.js'),source('src/features/research-flow/canvas-view.js')]);
 assert.match(research,/function stageConversationId\(\)/);
 assert.match(research,/Supervisor Agent · 阶段/);
 assert.match(research,/Supervisor Agent · 工作包/);
 assert.match(research,/本阶段的资产/);
 assert.match(research,/本工作包的资产/);
 assert.match(hierarchy,/打开阶段协作/);
 assert.match(hierarchy,/打开工作包协作/);
 assert.match(hierarchy,/打开任务协作/);
 assert.match(flow,/openCollaboration,/);
 assert.match(flow,/openAction:'scope-conversation'/);
 assert.match(flow,/locked:nodeLocked\(t\)/);
 assert.match(flow,/if\(nodeLocked\(t\)\)throw Error\('已完成节点只读'\)/);
 assert.match(canvas,/closest\('\.fc-drag-handle,\.fc-port,\.fc-node-pick'\)/);
 assert.doesNotMatch(canvas,/closest\('\.fc-node-operations,\.fc-drag-handle,\.fc-port'\)\)hideTip/);
 assert.match(canvas,/querySelector\('\.fc-tip-heading'\)\.insertAdjacentHTML\('afterend',[^\n]*fc-node-collaboration/);
 assert.doesNotMatch(canvas,/tip\.insertAdjacentHTML\('beforeend',[^\n]*fc-node-collaboration/);
});

test('entering a package focuses its first active TODO by default',async()=>{
 const [flow,lifecycle]=await Promise.all([source('src/features/research-flow/page.js'),source('src/features/research-flow/demo-lifecycle.js')]);
 assert.match(flow,/autoFocusFirstTask:detail\.autoFocusFirstTask!==false/);
 assert.match(lifecycle,/nodeId:'P1T2',autoFocusFirstTask:true/);
});

test('flow canvas initializes its camera before cards can receive focus',async()=>{
 const canvas=await source('src/features/research-flow/canvas-view.js');
 const hierarchy=await source('src/features/research-flow/hierarchy-view.js');
 const camera=canvas.indexOf('let camera=saved.sceneVersion');
 const cards=canvas.indexOf('cards.forEach(card=>');
 assert(camera>0&&cards>0&&camera<cards,'camera must exist before node focus and double-click handlers are attached');
 assert.match(canvas,/card\.addEventListener\('focusin',e=>\{if\(e\.target===card\)renderNodeTip\(id\)\}\)/);
 assert.match(canvas,/const row=card\.querySelector\('\.rf-task-node-top'\);if\(row\)/);
 assert.match(canvas,/querySelector\('\[data-select-node\]'\)\?\.setAttribute/);
 assert.match(hierarchy,/if\(!\(direction\|\|slide\)\|\|reduced\)\{switching=true;main\.setAttribute\('aria-busy','true'\);requestAnimationFrame\(commit\);return\}/);
});

test('special task previews use an 80 percent workspace and flow TODOs remain editable',async()=>{
 const page=await source('src/features/research-flow/page.js');
 const controller=await source('src/features/workflow/project-workspace-controller.js');
 const research=await source('src/features/workflow/research.js');
 const hierarchy=await source('src/features/research-flow/hierarchy-view.js');
 const canvas=await source('src/features/research-flow/canvas-view.js');
 const css=await source('src/styles/workspace-shell.css');
 assert.match(controller,/function emphasizePreview\(previewRatio=\.8/);
 assert.match(controller,/chatWidth=sharedWidth\*\(1-Math\.max\(\.5,Math\.min\(\.85,previewRatio\)\)\)/);
 assert.match(research,/append\(simulationWorkspace\);widenSpecialPreview\(\)/);
 assert.match(research,/emphasizePreview\(\.8,\{persist:false,reason:'special-preview'\}\)/);
 assert.match(css,/\.research-simulation-host \.calculation-workspace-head\{display:none\}/);
 assert.match(hierarchy,/readOnly:!!workPackage\.demo/);
 assert.match(hierarchy,/onOpenEditor:id=>ctx\.editInternalNode/);
 assert.match(hierarchy,/onDeleteSelection:ids=>ctx\.deleteInternalNodes/);
 assert.match(hierarchy,/editablePackage=id=>packageOptions\.tasks\.find\(task=>task\.id===id&&!task\.fileNode\)/);
 assert.match(hierarchy,/nodeEditorInfo:id=>editablePackage\(id\)\?packageOptions\.nodeEditorInfo\?\.\(id\):null/);
 assert.match(hierarchy,/const collaborationTarget=id=>\{const node=options\.tasks\.find\(n=>n\.id===id\)/);
 assert.match(hierarchy,/onSaveNode:\(id,values\)=>\{if\(editablePackage\(id\)\)packageOptions\.onSaveNode\?\.\(id,values\)\}/);
 assert.doesNotMatch(hierarchy,/data-v3-workbench|pv3-open-workbench|打开工作台/);
 assert.match(canvas,/if\(gesture\|\|!popover\.hidden\)return;hoverTimer=setTimeout\(\(\)=>\{if\(!gesture&&hoverNode===id\)renderNodeTip\(id\)\},260\)/);
 assert.match(canvas,/data-full-node-delete>删除任务/);
 assert.match(page,/nodeEditorInfo:projectEditorInfo/);
 assert.match(page,/internalNodeEditorInfo,saveInternalNode,editInternalNode,deleteInternalNodes/);
 assert.match(page,/rows:\(p,s,t\)=>\{let ws;try\{ws=JSON\.parse\(localStorage\.getItem\('synmat-task-workspaces'\)\|\|'\{\}'\)\[FlowHierarchyModel\.workspaceKey\(p,s,t\)\]\}catch\{\}return ws\?\.todos\?structuredClone\(ws\.todos\):null\}/);
 assert.doesNotMatch(page,/rows:\(p,s,t\)=>[^\n]*TaskExperimentPanel\.entries/);
});

test('node assets remain as a fixed preview tab while document tabs can close',async()=>{
 const research=await source('src/features/workflow/research.js');
 const css=await source('src/styles/workspace-shell.css');
 assert.match(research,/let previewMinimized=false/);
 assert.match(research,/active=assetsTab, opened=\[assetsTab\]/);
 assert.match(research,/function closePreviewTab\(name\)\{if\(name===assetsTab\)return;opened=opened\.filter\(item=>item!==name\);previewMinimized=false;if\(active===name\)active=opened\.at\(-1\)\|\|assetsTab/);
 assert.match(research,/n===assetsTab\?'':`<button class="research-tab-close"/);
 assert.match(research,/opened=\[assetsTab\];active=assetsTab/);
 assert.match(research,/all\('\[data-close\]'\)\.forEach\(button=>button\.onclick=\(\)=>closePreviewTab\(button\.dataset\.close\)\)/);
 assert.match(research,/function overview\(\)[^\n]*\$\{taskOperation\(\)\}/);
 assert.match(research,/data-restore-preview/);
 assert.match(research,/function restorePreview\(\)\{previewMinimized=false/);
 assert.match(research,/aria-label="工作区域已最小化"/);
 assert.match(css,/\.research-desk\.preview-minimized\{grid-template-columns:[^}]*54px/);
 assert.match(css,/\.research-preview-minimized\{[^}]*align-items:center;justify-content:flex-start;[^}]*width:54px/);
 assert.match(css,/\.research-preview-restore/);
 assert.match(css,/--workspace-title-row-height:54px/);
 assert.match(css,/\.research-panel-head\{height:var\(--workspace-title-row-height\)/);
 assert.match(css,/\.workspace-preview-head\{height:var\(--workspace-title-row-height\)/);
});

test('new work packages start with one default TODO and the node editor stays readable',async()=>{
 const page=await source('src/features/research-flow/page.js');
 const hierarchy=await source('src/features/research-flow/hierarchy-model.js');
 const canvas=await source('src/features/research-flow/canvas-view.js');
 const flowCss=await source('src/styles/research-flow.css');
 const taskCss=await source('src/styles/task-canvas.css');
 assert.match(page,/pack\.custom\?\[\{id:'TODO-001',text:'默认任务'/);
 assert.match(hierarchy,/task\.custom\?\[\{id:'TODO-001',text:'默认任务'/);
 assert.match(canvas,/className='fc-node-secondary-actions'/);
 assert.doesNotMatch(canvas,/编辑完整信息/);
 assert.match(canvas,/name="type" aria-label="节点类型"/);
 for(const type of ['结果文件','实验节点','模拟计算','分析节点','调研节点','临时任务'])assert.match(canvas,new RegExp(type));
 assert.match(canvas,/name="deliverables" aria-label="交付要求"/);
 assert.match(canvas,/deliverables:form\.querySelector\('\[name="deliverables"\]'\)/);
 assert.match(page,/deliverables:\(todo\.deliverables\|\|\[\]\)/);
 assert.match(page,/deliverables:next\.deliverables\.map\(description=>\(\{description\}\)\)/);
 assert.match(flowCss,/\.fc-node-tooltip\[role="dialog"\]\{width:390px;max-height:480px/);
 assert.match(taskCss,/\.fc-node-edit-actions button,.fc-node-secondary-actions button\{[^}]*white-space:nowrap/);
 assert.match(taskCss,/@media\(max-width:520px\)\{\.fc-node-tooltip\[role="dialog"\]/);
});

test('experiment TODOs create and retain an ELN link across every task entry path',async()=>{
 const [store,hierarchy,flow]=await Promise.all([source('src/features/experiments/store.js'),source('src/features/research-flow/hierarchy-view.js'),source('src/features/research-flow/page.js')]);
 const editor=await source('src/features/workflow/task-todo-editor.js');
 const opening=await source('src/features/workflow/node-opening.js');
 const taskCanvas=await source('src/features/workflow/task-canvas.js');
 const flowPage=await source('src/features/research-flow/page.js');
 assert.match(store,/function ensureTaskExperiment\(task,context=\{\}\)/);
 assert.match(store,/task\.experimentId=id/);
 assert.match(flow,/humanOnly:type==='实验节点'/);
 assert.match(hierarchy,/internalEditorInfo=id=>\{const node=internalNode\(id\);if\(!node\|\|node\.virtual\|\|node\.viewKind==='file'\)return null;return ctx\.internalNodeEditorInfo/);
 assert.match(hierarchy,/nodeEditorInfo:internalEditorInfo/);
 assert.match(store,/tasks:\[taskKey\]/);
 assert.match(editor,/ExperimentStore\.ensureTaskExperiment\(target/);
 assert.doesNotMatch(editor,/data-ut-save\)'\]\)\.disabled=experiment/);
 assert.match(taskCanvas,/ExperimentStore\.ensureTaskExperiment\(t/);
 assert.match(flowPage,/ExperimentStore\.ensureTaskExperiment\(todo/);
 assert.match(flowPage,/ExperimentStore\.ensureTaskExperiment\(node/);
 assert.match(opening,/const created=ExperimentStore\.ensureTaskExperiment\(n,context\)/);
 assert.doesNotMatch(opening,/不会自动创建实验记录/);
});

test('experiment and simulation TODOs open beside node assets in the unified workbench',async()=>{
 const [page,research,canvas,eln,workspaceCss]=await Promise.all([source('src/features/research-flow/page.js'),source('src/features/workflow/research.js'),source('src/features/research-flow/canvas-view.js'),source('src/features/experiments/eln-workspace.js'),source('src/styles/workspace-shell.css')]);
 assert.match(page,/function specialPreviewType\(node\)/);
 assert.match(page,/openAction:previewType\?'special-preview'/);
 assert.match(page,/taskNode=target\.scope==='task'\?internalWorkspaceState/);
 assert.match(page,/normalizedType=NodeQuickEditModel\.normalizeType\(type\)/);
 assert.match(page,/normalizedType==='模拟计算'/);
 assert.match(research,/assetsTab='overview'/);
 assert.match(research,/opened=\[assetsTab,elnTab\]/);
 assert.match(research,/opened=\[assetsTab,simulationTab\]/);
 assert.match(research,/documentLabel=name=>name===assetsTab\?'节点资产'/);
 assert.match(research,/!opened\.includes\(elnTab\)\|\|active!==elnTab/);
 assert.match(research,/!simulationTask\(\)\|\|!opened\.includes\(simulationTab\)/);
 assert.match(canvas,/selectedType=\(\)=>type\?\.value\|\|meta\.type/);
 assert.match(canvas,/executionMode:isExperiment\(\)\?'human':isSimulation\(\)\?'simulation'/);
 assert.match(research,/person:'lin',embedded:true/);
 assert.match(eln,/C\.env\.embedded\?'':`<div class="eln-topline">/);
 assert.match(workspaceCss,/body\.flow-canvas-active \.rf-workspace-resizer\{grid-column:2;z-index:7;background:transparent;border:0\}/);
});

test('T11 uses contiguous task numbering with parallel experiments and one simulation',async()=>{
 const research=await source('src/features/workflow/research.js');
 for(let i=1;i<=6;i++)assert.match(research,new RegExp(`id:'TODO-00${i}'`));
 assert.equal((research.match(/type:'实验'/g)||[]).length>=3,true);
 assert.match(research,/type:'计算模拟'[^\n]*executionMode:'simulation'/);
 assert.match(research,/branch=\['TODO-002','TODO-003','TODO-004','TODO-005'\]/);
 assert.match(research,/t11TemplateVersion:1/);
});

test('task flow offers draggable Agent creation and highlights active Agent work',async()=>{
 const hierarchy=await source('src/features/research-flow/hierarchy-view.js');
 const model=await source('src/features/research-flow/hierarchy-model.js');
 const canvas=await source('src/features/research-flow/canvas-view.js');
 const css=await source('src/styles/task-canvas.css');
 assert.match(hierarchy,/options\.agentPalette=true/);
 assert.match(hierarchy,/options\.onCreateNode=\(type,position\)/);
 assert.match(model,/agentCandidates=activeRows\.length\?activeRows:packageActive/);
 assert.match(model,/agentRows\.forEach\(row=>\{row\.agentWorking=true\}/);
 assert.match(canvas,/setAttribute\('aria-label','Agent 快捷创建'\)/);
 for(const label of ['分析','调研','DOE'])assert.match(canvas,new RegExp(`'${label}'`));
 assert.match(canvas,/安排 Agent 工作/);
 assert.match(canvas,/o\.onCreateNode\?\.\(button\.dataset\.agentCreate,point,\[\]\)/);
 assert.match(css,/\.pv3-agent-working/);
 assert.match(css,/animation:agent-working-spin/);
 assert.match(css,/\.pv3-agent-palette\{left:calc\(var\(--pv3-agent-width,0px\) \+ var\(--pv3-boundary-inset,12px\) \+ var\(--pv3-boundary-width,56px\) \+ var\(--pv3-boundary-gap,12px\)\);top:calc\(var\(--pv3-top-clearance,104px\) \+ 6px\)/);
 assert.match(hierarchy,/agentToolGap=level==='internal'\?48:0/);
});

test('project overview is a secondary page and project rows open the workbench',async()=>{
 const [index,projects,overview,tour]=await Promise.all([
  source('index.html'),
  source('src/features/projects/page.js'),
  source('src/features/project-overview/page.js'),
  source('src/features/demo-guide/page-tour.js')
 ]);
 assert.doesNotMatch(index,/data-nav="概览"/);
 assert.match(projects,/data-project-open-workbench role="link" tabindex="0"/);
 assert.match(projects,/data-project-action="overview"/);
 assert.match(projects,/class="btn primary" data-project-action="workbench"[^>]*>工作台<\/button>/);
 assert.doesNotMatch(projects,/data-project-action="flow"/);
 assert.match(projects,/openDestination\(project,'workbench'\)/);
 assert.match(projects,/synmat:open-project-overview/);
 assert.match(overview,/synmat:open-project-overview/);
 assert.match(overview,/b\.dataset\.nav==='项目列表'/);
 assert.doesNotMatch(tour,/项目列表、项目概览/);
});

test('Supervisor conversations open workflow views while task Agent conversations open workbenches',async()=>{
 const [flow,research,hierarchy,canvas,components,styles,tour]=await Promise.all([
  source('src/features/research-flow/page.js'),
  source('src/features/workflow/research.js'),
  source('src/features/research-flow/hierarchy-view.js'),
  source('src/features/research-flow/canvas-view.js'),
  source('src/features/workflow/project-workspace-components.js'),
  source('src/styles/workspace-shell.css'),
  source('src/features/demo-guide/page-tour.js')
 ]);
 assert.match(flow,/Supervisor Agent · 阶段工作流/);
 assert.match(flow,/Supervisor Agent · 工作包/);
 assert.match(flow,/kind:'task'/);
 assert.match(flow,/if\(row\.kind==='task'\)/);
 assert.match(flow,/createFlowConversation/);
 assert.match(flow,/window\.ProjectConversationCatalog/);
 assert.match(flow,/rf-new-conversation-start/);
 assert.match(flow,/level:c\.packageId\?'internal':'packages'/);
 assert.match(research,/ProjectConversationCatalog\?\.rows/);
 assert.match(research,/ProjectConversationCatalog\.open\(id\)/);
 assert.match(hierarchy,/selectionChatLabel:'新建对话'/);
 assert.match(canvas,/o\.onCreateConversation\|\|o\.onAddToChat/);
 assert.match(components,/data-conversation-search/);
 assert.match(components,/data-conversation-search-toggle/);
 assert.match(components,/data-conversation-new/);
 assert.match(components,/synmat:new-flow-conversation/);
 assert.doesNotMatch(components,/data-workspace-project/);
 assert.match(components,/<strong class="workspace-project-current">/);
 assert.match(components,/bindConversationSearch/);
 assert.match(flow,/createBlankFlowConversation/);
 assert.match(flow,/document\.addEventListener\('synmat:new-flow-conversation'/);
 assert.match(styles,/\.rf-new-conversation-start/);
 assert.doesNotMatch(research,/data-project-workspace-view/);
 assert.doesNotMatch(hierarchy,/data-project-workspace-view/);
 assert.doesNotMatch(tour,/id:'switcher'/);
});

test('conversation rail icons distinguish workflow conversations from task workspaces',async()=>{
 const page=await source('src/features/research-flow/page.js'),research=await source('src/features/workflow/research.js'),index=await source('index.html');
 assert.match(page,/meta:pack\.id\+' · Supervisor Agent · 工作包',icon:'flow',kind:'workflow'/);
 assert.match(page,/icon:'task-tools',kind:'task'/);
 assert.match(page,/icon:'flow',kind:'workflow-chat'/);
 assert.match(research,/meta:'Supervisor Agent · 工作包',icon:'flow'/);
 assert.match(research,/icon:'task-tools'/);
 assert.match(index,/symbol id="task-tools"/);
 assert.doesNotMatch(research,/id="research-conversation-back"/);
});

test('flow boundary rails label upstream inputs and downstream outputs',async()=>{
 const hierarchy=await source('src/features/research-flow/hierarchy-view.js');
 assert.match(hierarchy,/上游输入/);
 assert.match(hierarchy,/向下输出/);
});

test('conversation rail shows the project name and experiment entries reuse the task workbench ELN',async()=>{
 const [components,experiments,flow,research]=await Promise.all([
  source('src/features/workflow/project-workspace-components.js'),
  source('src/features/experiments/page.js'),
  source('src/features/research-flow/page.js'),
  source('src/features/workflow/research.js')
 ]);
 assert.match(components,/ProjectStore\.active\?\.\(\)\?\.name/);
 assert.match(components,/<span title="\$\{safe\(projectTitle\)\}">\$\{safe\(projectTitle\)\}<\/span>/);
 assert.doesNotMatch(experiments,/\$\{id\?\(current\(\)\?eln\(current\(\)/);
 assert.match(experiments,/function workspaceTarget\(e\)/);
 assert.match(experiments,/previewType:'experiment'/);
 assert.match(experiments,/internalNode:\{id:target\.taskId/);
 assert.match(experiments,/legacyId\)setTimeout\(\(\)=>openExperiment\(legacyId\),0\)/);
 assert.match(flow,/for\(const key of \['openAction','previewType','internalNode','experimentId'\]\)/);
 assert.match(research,/opened=\[assetsTab,elnTab\]/);
});

test('project overview and project assets share one stable header and tab toolbar',async()=>{
 const [shell,overview,assets,index,styles]=await Promise.all([
  source('src/features/project-overview/shell.js'),
  source('src/features/project-overview/page.js'),
  source('src/features/project-assets/page.js'),
  source('index.html'),
  source('src/styles/project-overview.css')
 ]);
 assert.match(index,/project-overview\/shell\.js/);
 assert.match(shell,/function projectHeader\(project\)/);
 assert.match(shell,/function navigation\(active='overview'\)/);
 assert.match(shell,/role="tablist" aria-label="项目概览导航"/);
 assert.match(shell,/aria-label="进入项目流程"/);
 assert.match(overview,/ProjectOverviewShell\.projectHeader\(project\)/);
 assert.match(overview,/ProjectOverviewShell\.navigation\('overview'\)/);
 assert.match(overview,/ov-guided project-overview-content/);
 assert.match(assets,/ProjectOverviewShell\.projectHeader\(project\)/);
 assert.match(assets,/ProjectOverviewShell\.navigation\('assets'\)/);
 assert.match(assets,/pa-main project-overview-content/);
 assert.match(styles,/\.ov-guided\.project-overview-content,\.pa-main\.project-overview-content/);
});
