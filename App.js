// app.js
// keep everything namespaced here
let sharedHoverDate = null;
let sharedHoverValue = null;
// --- In-memory state ---
const projects = [
  {
    id: 'P-001', code:'P-001', name: 'Powermason Warehouse', type:'Building', description:'Warehouse for materials', client:'Acme Builders', clientContact:'acme@example.com', contractor:'Powermason Inc', start:'2025-06-01', end:'2025-12-20', status: 'On Track', budget: 420000, spent: 158900, progress: 38,
    location:'Brgy. Sta Cruz, Manila', coords:'14.5995,120.9842', scope:'Foundation,Structure,Roof', stakeholders:['Ana Cruz:PM'], resources:['20 manpower','1 crane'], permits:'PRM-2025-001', safety:'OSHA compliant', audit:[], progressEntries:[]
  },
  {
    id: 'P-002', code:'P-002', name: 'Riverbank Bridge Repair', type:'Infrastructure', description:'Repair and reinforcement of riverbank bridge', client:'City Council', clientContact:'city@example.gov', contractor:'BridgeWorks', start:'2025-05-15', end:'2025-11-30', status:'Delayed', budget: 680000, spent: 412000, progress: 55,
    location:'Riverbank Rd', coords:'14.7000,120.9000', scope:'Repair,Reinforcement', stakeholders:['Joel Ramos:PM'], resources:['30 manpower','2 excavators'], permits:'BRG-2025-07', safety:'Env clearance done', audit:[], progressEntries:[]
  }
];
const tasks = [];
const ledger = [];

// --- Utilities ---
function qs(sel){return document.querySelector(sel)}
function qsa(sel){return Array.from(document.querySelectorAll(sel))}
function formatMoney(n){return '₱' + Number(n||0).toLocaleString()}
function nowDate(){return new Date().toISOString().slice(0,10)}

// --- Navigation ---
document.addEventListener('DOMContentLoaded', () => {
  qsa('nav.sidebar button').forEach(btn=>btn.addEventListener('click',()=>{
    qsa('nav.sidebar button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const sec = btn.dataset.section;
    qsa('main section').forEach(s=>s.style.display = s.id===sec ? '' : 'none');
    renderAll();
  }));

  qs('#btnNewProject').addEventListener('click', ()=>{
    qsa('nav.sidebar button').forEach(b=>b.classList.remove('active'));
    const btn = qsa('nav.sidebar button')[1]; btn.classList.add('active');
    qsa('main section').forEach(s=>s.style.display = s.id==='profiling' ? '' : 'none');
    renderAll();
  });

  // wire forms and buttons
  setupForms();
  renderAll();

  // expose for debugging
  window.__PM = {projects,tasks,ledger,renderAll};
});

// --- Rendering ---
function renderAll(){ renderKPIs(); renderProjectsTable(); renderProjectList(); renderTaskSelectors(); renderTaskBoard(); renderProgressArea(); renderLedger(); renderBudgetSummary();renderProjectHealth();renderCharts(); renderQuickSummary(); renderReportSelectors(); renderScheduledList(); }

function renderKPIs(){
  const totalBudget = projects.reduce((s,p)=>s+p.budget,0);
  const totalSpent = projects.reduce((s,p)=>s+p.spent,0);
  const avgProgress = projects.length? Math.round(projects.reduce((s,p)=>s+p.progress,0)/projects.length):0;
  qs('#totalBudget').textContent = formatMoney(totalBudget);
  qs('#totalSpent').textContent = formatMoney(totalSpent);
  qs('#avgProgress').textContent = avgProgress + '%';
}

function renderProjectsTable(){
  const tbody = qs('#projectsTable'); tbody.innerHTML = '';
  projects.forEach(p=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><div style='font-weight:700'>${p.name}</div><div class='muted small'>${p.code}</div></td><td class='small'>${p.type}</td><td>${p.start} → ${p.end}</td><td><div class='progress-bar'><i style='width:${p.progress}%'></i></div><div class='muted' style='margin-top:6px'>${p.progress}%</div></td><td>${formatMoney(p.budget)}</td>`;
    tbody.appendChild(tr);
  });
}

function renderProjectList(){
  const wrap = qs('#projectList'); wrap.innerHTML = '';
  projects.forEach((p,idx)=>{
    const el = document.createElement('div'); el.className='ledger-row'; el.style.cursor='pointer';
    el.innerHTML = `<div><div style='font-weight:600'>${p.name}</div><div class='muted'>${p.client} • ${p.start} - ${p.end}</div><div class='small muted'>${p.location} • ${p.permits || ''}</div></div><div><button class='btn small' data-idx='${idx}'>View</button></div>`;
    wrap.appendChild(el);
  });
  qsa('#projectList button').forEach(b=>b.addEventListener('click',e=>{ const p=projects[Number(e.target.dataset.idx)]; openProjectDetail(p); }));
}

function openProjectDetail(p){
  // populate profiling form with values for edit
  qs('#pCode').value = p.code || p.id;
  qs('#pName').value = p.name || '';
  qs('#pType').value = p.type || '';
  qs('#pDesc').value = p.description || '';
  qs('#pLocation').value = p.location || '';
  qs('#pCoords').value = p.coords || '';
  qs('#pClient').value = p.client || '';
  qs('#pClientContact').value = p.clientContact || '';
  qs('#pContractor').value = p.contractor || '';
  qs('#pStart').value = p.start || '';
  qs('#pEnd').value = p.end || '';
  qs('#pBudget').value = p.budget || 0;
  qs('#pScope').value = p.scope || '';
  qs('#pStakeholders').value = (p.stakeholders || []).join(',');
  qs('#pResources').value = (p.resources || []).join(',');
  qs('#pPermits').value = p.permits || '';
  qs('#pSafety').value = p.safety || '';
  // switch to profiling section
  qsa('nav.sidebar button').forEach(b=>b.classList.remove('active'));
  qsa('nav.sidebar button')[1].classList.add('active');
  qsa('main section').forEach(s=>s.style.display = s.id==='profiling' ? '' : 'none');
  renderAll();
  renderHealthHistory();
  renderProjectHealth();
  renderBudgetSummary();
}

function renderTaskSelectors(){
  const sel1 = qs('#taskProject'); const sel2 = qs('#costProject');
  if(!sel1 || !sel2) return;
  [sel1, sel2].forEach(s=>s.innerHTML='');
  projects.forEach(p=>{
    const opt = `<option value='${p.id}'>${p.name}</option>`;
    sel1.insertAdjacentHTML('beforeend',opt);
    sel2.insertAdjacentHTML('beforeend',opt);
  });
}

function renderTaskBoard(){
  const wrap = qs('#taskBoard'); wrap.innerHTML = '';
  if(tasks.length===0){ wrap.innerHTML='<div class="muted">No tasks yet.</div>'; return; }
  tasks.forEach(t=>{
    const p = projects.find(x=>x.id===t.projectId) || {};
    const el = document.createElement('div'); el.className='card'; el.style.marginBottom='8px';
    el.innerHTML = `<div style='display:flex;justify-content:space-between'><div><div style='font-weight:700'>${t.taskId || ''} ${t.name}</div><div class='muted'>${p.name}</div></div><div class='muted'>${t.start || ''} → ${t.end || ''}</div></div><div class='small muted' style='margin-top:8px'>Dependencies: ${t.deps || '—'} • Manpower: ${t.manpower || '—'} • Equipment: ${t.equipment || '—'}</div>`;
    wrap.appendChild(el);
  });
}

function renderProgressArea(){
  const wrap = qs('#progressArea'); wrap.innerHTML='';
  projects.forEach(p=>{
    const el = document.createElement('div'); el.className='card';
    el.innerHTML = `<div style='display:flex;justify-content:space-between;align-items:center'><div><div style='font-weight:700'>${p.name}</div><div class='muted'>${p.client}</div></div><div style='font-weight:700'>${p.progress}%</div></div><div style='height:10px;margin-top:10px' class='progress-bar'><i style='width:${p.progress}%'></i></div><div style='margin-top:10px;display:flex;gap:8px;align-items:center'><input type='range' min='0' max='100' value='${p.progress}' data-id='${p.id}' /><button class='btn' data-id='${p.id}'>+5%</button><button class='btn' data-id='${p.id}'>-5%</button><label style="margin-left:auto;display:flex;gap:8px;align-items:center"><input type='file' accept='image/*' data-id='${p.id}' /> <span class='muted small'>Upload site photo</span></label></div><div class='small muted' style='margin-top:8px'>Photos:</div><div class='flex' style='margin-top:8px' id='photos-${p.id}'></div>`;
    wrap.appendChild(el);
  });
  // handlers
  qsa('#progressArea input[type=range]').forEach(r=>r.addEventListener('input',e=>{ const id=e.target.dataset.id; const v=Number(e.target.value); const pi=projects.find(p=>p.id===id); pi.progress=v; pi.audit = pi.audit || []; pi.audit.push({ts:nowDate(),actor:'user',action:`progress set to ${v}%`}); renderAll(); }));
  qsa('#progressArea .btn').forEach(b=>b.addEventListener('click',e=>{ const id=e.target.dataset.id; const pi=projects.find(p=>p.id===id); if(e.target.textContent==='+5%') pi.progress=Math.min(100,pi.progress+5); else pi.progress=Math.max(0,pi.progress-5); pi.audit = pi.audit || []; pi.audit.push({ts:nowDate(),actor:'user',action:`progress adjusted to ${pi.progress}%`}); renderAll(); }));
  // photo upload
  qsa('#progressArea input[type=file]').forEach(inp=>inp.addEventListener('change',e=>{
    const id=e.target.dataset.id; const file=e.target.files[0]; if(!file) return;
    const reader = new FileReader(); reader.onload = function(ev){ const data = ev.target.result; const p = projects.find(x=>x.id===id); p.progressEntries = p.progressEntries || []; p.progressEntries.unshift({date:nowDate(),data,name:file.name}); p.audit = p.audit || []; p.audit.push({ts:nowDate(),actor:'user',action:`uploaded photo ${file.name}`}); renderAll(); };
    reader.readAsDataURL(file);
  }));
  // render thumbnails
  projects.forEach(p=>{
    const container = qs('#photos-'+p.id);
    if(!container) return;
    container.innerHTML = '';
    (p.progressEntries||[]).slice(0,6).forEach(pe=>{
      const img = document.createElement('img'); img.src = pe.data; img.style.width='80px'; img.style.height='60px'; img.style.objectFit='cover'; img.style.borderRadius='6px'; img.style.boxShadow='0 3px 10px rgba(0,0,0,0.08)'; img.title = pe.date + ' — ' + (pe.name||''); img.style.cursor='pointer'; container.appendChild(img);
    });
  });
}

function renderLedger(){
  const wrap = qs('#ledger'); wrap.innerHTML='';
  if(ledger.length===0){ wrap.innerHTML='<div class="muted">No ledger entries yet.</div>'; return; }
  ledger.forEach(l=>{
    const p = projects.find(x=>x.id===l.projectId) || {};
    const el = document.createElement('div'); el.className='ledger-row';
    el.innerHTML = `<div>${l.date}</div><div style='flex:1;padding-left:10px'>${p.name} — <span class='muted'>${l.description}</span></div><div style='font-weight:700'>${formatMoney(l.amount)}</div>`;
    wrap.appendChild(el);
  });
}

function renderProjectHealth() {
  const wrap = qs('#projectHealth');
  if (!wrap) return;

  let html = `<table>
    <thead>
      <tr>
        <th>Project</th>
        <th>Health</th>
        <th>Budget Status</th>
        <th>Schedule Status</th>
        <th>Risk</th>
      </tr>
    </thead>
    <tbody>`;

  const today = new Date();

  projects.forEach(p => {
    const start = new Date(p.start);
    const end = new Date(p.end);
    const totalDays = (end - start) / (1000 * 60 * 60 * 24);
    const elapsedDays = (today - start) / (1000 * 60 * 60 * 24);
    const timePercent = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));

    const budgetPercent = (p.spent / p.budget) * 100;
    const progressDiff = p.progress - timePercent;

    let healthClass = 'health-good';
    let healthLabel = '🟢 On Track';
    let risk = 'Low';

    if (budgetPercent > timePercent + 10 || progressDiff < -10) {
      healthClass = 'health-critical';
      healthLabel = '🔴 Critical';
      risk = 'High';
    } else if (budgetPercent > timePercent || progressDiff < 0) {
      healthClass = 'health-warning';
      healthLabel = '🟡 Warning';
      risk = 'Medium';
    }

    // ✅ Log to project audit history
    p.audit = p.audit || [];
    const lastAudit = p.audit[p.audit.length - 1];
    const todayDate = nowDate();
    const newAction = `Health: ${healthLabel}, Budget ${budgetPercent.toFixed(1)}%, Time ${timePercent.toFixed(1)}%, Progress ${p.progress}%`;

    // Only log if it’s new or the status changed
    if (!lastAudit || lastAudit.ts !== todayDate || !lastAudit.action.includes(healthLabel)) {
      p.audit.push({
        ts: todayDate,
        actor: 'system',
        action: newAction
      });
    }

    html += `<tr>
      <td>${p.name}</td>
      <td class="${healthClass}">${healthLabel}</td>
      <td>${budgetPercent.toFixed(1)}% spent / ${timePercent.toFixed(1)}% time</td>
      <td>${progressDiff >= 0 ? '+' : ''}${progressDiff.toFixed(1)}% vs. schedule</td>
      <td>${risk}</td>
    </tr>`;
  });

  html += `</tbody></table>`;
  wrap.innerHTML = html;
}

function renderBudgetSummary() {
  const wrap = qs('#budgetSummary');
  if (!wrap) return;

  let html = `<table>
    <thead>
      <tr>
        <th>Project</th>
        <th>Budget</th>
        <th>Spent</th>
        <th>Remaining</th>
        <th>% Used</th>
      </tr>
    </thead>
    <tbody>`;

  projects.forEach(p => {
    const remaining = p.budget - p.spent;
    const percentUsed = p.budget > 0 ? ((p.spent / p.budget) * 100).toFixed(1) : 0;
    html += `<tr>
      <td>${p.name}</td>
      <td>${formatMoney(p.budget)}</td>
      <td>${formatMoney(p.spent)}</td>
      <td>${formatMoney(remaining)}</td>
      <td>${percentUsed}%</td>
    </tr>`;
  });

  html += `</tbody></table>`;
  wrap.innerHTML = html;
}


// --- Charts (simple canvas drawing) ---
function renderCharts() {
  drawCostChart();
  drawProgressChart();
}

function drawCostChart() {
  const canvas = qs('#costChart');
  const tooltip = qs('#costTooltip');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const rootStyles = getComputedStyle(document.documentElement);
  const flamingo = rootStyles.getPropertyValue('--flamingo').trim();
  const santaFe = rootStyles.getPropertyValue('--santa-fe').trim();
  const corduroy = rootStyles.getPropertyValue('--corduroy').trim();

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Determine global date range
  let allDates = [];
  projects.forEach(p => {
    const start = new Date(p.start);
    const end = new Date(p.end);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 15)) {
      allDates.push(new Date(d).toISOString().slice(0, 10));
    }
  });
  allDates = [...new Set(allDates)].sort();

  // Calculate average budget & spent for each date
  const budgetData = [];
  const spentData = [];

  allDates.forEach(date => {
    let totalBudget = 0, totalSpent = 0, count = 0;
    projects.forEach(p => {
      totalBudget += p.budget;
      // Approximate spent as proportion of elapsed time
      const start = new Date(p.start);
      const end = new Date(p.end);
      const totalDays = (end - start) / (1000 * 60 * 60 * 24);
      const elapsedDays = (new Date(date) - start) / (1000 * 60 * 60 * 24);
      const progress = Math.max(0, Math.min(1, elapsedDays / totalDays));
      totalSpent += p.spent * progress;
      count++;
    });
    budgetData.push(totalBudget / count);
    spentData.push(totalSpent / count);
  });

  // Chart dimensions
  const padding = 50;
  const w = canvas.width - padding * 2;
  const h = canvas.height - padding * 2;
  const maxVal = Math.max(...budgetData, ...spentData);

  const pointsBudget = [];
  const pointsSpent = [];

  function getX(i) { return padding + (i / (allDates.length - 1)) * w; }
  function getY(val) { return padding + (h - (val / maxVal) * h); }

  // Axes
  ctx.strokeStyle = '#ccc';
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, padding + h);
  ctx.lineTo(padding + w, padding + h);
  ctx.stroke();

  // Y labels
  ctx.fillStyle = corduroy;
  ctx.font = '12px sans-serif';
  ctx.fillText(maxVal.toLocaleString(), 5, padding + 5);
  ctx.fillText('0', 10, padding + h);

  // X labels (limit to ~5)
  const stepLabel = Math.ceil(allDates.length / 5);
  allDates.forEach((d, i) => {
    if (i % stepLabel === 0 || i === allDates.length - 1) {
      ctx.save();
      ctx.translate(getX(i), padding + h + 15);
      ctx.rotate(-0.5);
      ctx.fillText(d, 0, 0);
      ctx.restore();
    }
  });

  if (sharedHoverDate && pt.date === sharedHoverDate) {
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
}

  // Draw smooth budget line
  ctx.strokeStyle = santaFe;
  ctx.beginPath();
  budgetData.forEach((val, i) => {
    const x = getX(i), y = getY(val);
    pointsBudget.push({ x, y, date: allDates[i], value: val, label: 'Budget' });
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Draw smooth spent line
  ctx.strokeStyle = flamingo;
  ctx.beginPath();
  spentData.forEach((val, i) => {
    const x = getX(i), y = getY(val);
    pointsSpent.push({ x, y, date: allDates[i], value: val, label: 'Spent' });
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Draw points as circles
  ctx.fillStyle = santaFe;
  pointsBudget.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = flamingo;
  pointsSpent.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); });

  // Tooltip interactivity
  canvas.onmousemove = e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  let found = null;
  [...pointsBudget, ...pointsSpent].forEach(pt => {
    if (Math.abs(mx - pt.x) < 5 && Math.abs(my - pt.y) < 5) found = pt;
  });

  if (found) {
    sharedHoverDate = found.date; // 🔹 set global date
    drawProgressChart(); // 🔹 re-render progress chart with highlight

    tooltip.style.left = e.clientX + 10 + 'px';
    tooltip.style.top = e.clientY - 20 + 'px';
    tooltip.style.display = 'block';
    tooltip.innerHTML = `<strong>${found.label}</strong><br>${found.date}<br>₱${found.value.toLocaleString()}`;
  } else {
    sharedHoverDate = null;
    drawProgressChart();
    tooltip.style.display = 'none';
  }
};
  canvas.onmouseleave = () => {
    sharedHoverDate = null; // 🔹 reset global date
    drawProgressChart(); // 🔹 re-render progress chart without highlight
    tooltip.style.display = 'none';
  };
}


function drawProgressChart() {
  const canvas = qs('#progressChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Tooltip for progress chart
  let tooltip = qs('#progressTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'progressTooltip';
    tooltip.style.position = 'absolute';
    tooltip.style.background = 'white';
    tooltip.style.padding = '4px 8px';
    tooltip.style.borderRadius = '4px';
    tooltip.style.boxShadow = '0 2px 6px rgba(0,0,0,0.15)';
    tooltip.style.fontSize = '12px';
    tooltip.style.pointerEvents = 'none';
    tooltip.style.display = 'none';
    document.body.appendChild(tooltip);
  }

  const rootStyles = getComputedStyle(document.documentElement);
  const flamingo = rootStyles.getPropertyValue('--flamingo').trim();
  const santaFe = rootStyles.getPropertyValue('--santa-fe').trim();
  const corduroy = rootStyles.getPropertyValue('--corduroy').trim();
  const colors = [flamingo, santaFe, corduroy];

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Simulated timeline: 6 evenly spaced points between start & end
  let allDates = [];
  projects.forEach(p => {
    const start = new Date(p.start);
    const end = new Date(p.end);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + Math.ceil((end - start) / (1000 * 60 * 60 * 24 * 5)))) {
      allDates.push(new Date(d).toISOString().slice(0, 10));
    }
  });
  allDates = [...new Set(allDates)].sort();

  // Chart dimensions
  const padding = 50;
  const w = canvas.width - padding * 2;
  const h = canvas.height - padding * 2;
  const maxVal = 100;

  const allPoints = [];

  function getX(i) { return padding + (i / (allDates.length - 1)) * w; }
  function getY(val) { return padding + (h - (val / maxVal) * h); }

  // Axes
  ctx.strokeStyle = '#ccc';
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, padding + h);
  ctx.lineTo(padding + w, padding + h);
  ctx.stroke();

  // Y labels
  ctx.fillStyle = corduroy;
  ctx.font = '12px sans-serif';
  ctx.fillText('100%', 5, padding + 5);
  ctx.fillText('0%', 10, padding + h);

  // X labels (limit to ~5)
  const stepLabel = Math.ceil(allDates.length / 5);
  allDates.forEach((d, i) => {
    if (i % stepLabel === 0 || i === allDates.length - 1) {
      ctx.save();
      ctx.translate(getX(i), padding + h + 15);
      ctx.rotate(-0.5);
      ctx.fillText(d, 0, 0);
      ctx.restore();
    }
  });

  if (sharedHoverDate && pt.date === sharedHoverDate) {
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
}

  // Draw each project's progress line
  projects.forEach((p, idx) => {
    ctx.strokeStyle = colors[idx % colors.length];
    ctx.beginPath();
    const points = [];
    allDates.forEach((date, i) => {
      const start = new Date(p.start);
      const end = new Date(p.end);
      const totalDays = (end - start) / (1000 * 60 * 60 * 24);
      const elapsedDays = (new Date(date) - start) / (1000 * 60 * 60 * 24);
      const progress = Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100));
      const x = getX(i), y = getY(progress);
      points.push({ x, y, date, value: progress, label: p.name, color: colors[idx % colors.length] });
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Points as circles
    ctx.fillStyle = colors[idx % colors.length];
    points.forEach(pt => { ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2); ctx.fill(); });

    allPoints.push(...points);
  });

  // Tooltip interactivity
  canvas.onmousemove = e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  let found = null;
  allPoints.forEach(pt => {
    if (Math.abs(mx - pt.x) < 5 && Math.abs(my - pt.y) < 5) found = pt;
  });

  if (found) {
    sharedHoverDate = found.date; // 🔹 set global date
    drawCostChart(); // 🔹 re-render cost chart with highlight

    tooltip.style.left = e.clientX + 10 + 'px';
    tooltip.style.top = e.clientY - 20 + 'px';
    tooltip.style.display = 'block';
    tooltip.innerHTML = `<strong>${found.label}</strong><br>${found.date}<br>${found.value.toFixed(1)}%`;
  } else {
    sharedHoverDate = null;
    drawCostChart();
    tooltip.style.display = 'none';
  }
};
  canvas.onmouseleave = () => {
    sharedHoverDate = null; // 🔹 reset global date
    drawCostChart(); // 🔹 re-render cost chart without highlight
    tooltip.style.display = 'none';
  };
}

// --- Forms ---
function setupForms(){
  const frmProject = qs('#frmProject');
  const frmTask = qs('#frmTask');
  const frmCost = qs('#frmCost');

  if(frmProject){
    frmProject.addEventListener('submit', e=>{
      e.preventDefault();
      const code = qs('#pCode').value.trim()||('P-'+Math.floor(Math.random()*9000+1000));
      const name = qs('#pName').value.trim(); const type = qs('#pType').value.trim(); const desc = qs('#pDesc').value.trim();
      const location = qs('#pLocation').value.trim(); const coords = qs('#pCoords').value.trim();
      const client = qs('#pClient').value.trim(); const clientContact = qs('#pClientContact').value.trim();
      const contractor = qs('#pContractor').value.trim(); const start = qs('#pStart').value; const end = qs('#pEnd').value; const budget = Number(qs('#pBudget').value||0);
      const scope = qs('#pScope').value.trim(); const stakeholders = qs('#pStakeholders').value.split(',').map(s=>s.trim()).filter(Boolean);
      const resources = qs('#pResources').value.split(',').map(s=>s.trim()).filter(Boolean); const permits = qs('#pPermits').value.trim(); const safety = qs('#pSafety').value.trim();
      // find existing project by code
      let project = projects.find(p=>p.code===code || p.id===code);
      if(project){
        // update
        project.name=name; project.type=type; project.description=desc; project.location=location; project.coords=coords; project.client=client; project.clientContact=clientContact; project.contractor=contractor; project.start=start; project.end=end; project.budget=budget; project.scope=scope; project.stakeholders=stakeholders; project.resources=resources; project.permits=permits; project.safety=safety; project.audit = project.audit || []; project.audit.push({ts:nowDate(),actor:'user',action:'profile updated'});
        alert('Project updated');
      } else {
        const id = code;
        project = { id, code, name, type, description:desc, client, clientContact, contractor, start, end, status:'Planned', budget, spent:0, progress:0, location, coords, scope, stakeholders, resources, permits, safety, audit:[{ts:nowDate(),actor:'user',action:'created'}], progressEntries:[] };
        projects.push(project);
        alert('Project created');
      }
      qs('#frmProject').reset(); renderAll();
    });
  }

  if(frmTask){
    frmTask.addEventListener('submit', e=>{
      e.preventDefault();
      const projectId = qs('#taskProject').value; const taskId = qs('#taskId').value.trim(); const name = qs('#taskName').value.trim(); const start=qs('#taskStart').value; const end=qs('#taskEnd').value; const deps = qs('#taskDeps').value.trim(); const manpower = qs('#taskManpower').value.trim(); const equipment = qs('#taskEquipment').value.trim();
      tasks.push({id:Date.now(),projectId,taskId,name,start,end,deps,manpower,equipment,progress:0}); renderAll(); qs('#frmTask').reset();
    });
  }

  if(frmCost){
    frmCost.addEventListener('submit', e=>{
      e.preventDefault();
      const projectId = qs('#costProject').value; const category = qs('#costCategory').value; const desc = qs('#costDesc').value.trim(); const amount = Number(qs('#costAmount').value||0);
      const rec = {id:Date.now(),projectId,category,description:desc,amount,date:nowDate()}; ledger.unshift(rec);
      const p = projects.find(x=>x.id===projectId); if(p) { p.spent = (p.spent||0) + amount; p.audit = p.audit || []; p.audit.push({ts:nowDate(),actor:'user',action:`expense recorded ${amount} (${category})`}); }
      qs('#frmCost').reset(); renderAll();
    });
  }

  // report and scheduled buttons
  qs('#btnExportCSV') && qs('#btnExportCSV').addEventListener('click', ()=>{
    const sel = qs('#reportProject').value; const ids = sel==='all'? projects.map(p=>p.id) : [sel];
    const rows = buildReportRows(ids);
    const csv = rows.map(r=>r.map(c=>`"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='project_report_'+new Date().toISOString().slice(0,10)+'.csv'; a.click(); URL.revokeObjectURL(url);
  });

  qs('#btnExportHTML') && qs('#btnExportHTML').addEventListener('click', ()=>{
    const sel = qs('#reportProject').value; const ids = sel==='all'? projects.map(p=>p.id) : [sel];
    const rows = buildReportRows(ids);
    let html = `<html><head><title>Report</title><style>body{font-family:sans-serif}</style></head><body><h2>Project Report</h2><table border='1' cellpadding='6' cellspacing='0'>`;
    rows.forEach((r,i)=>{ html += '<tr>'+r.map(c=>`<td>${c||''}</td>`).join('')+'</tr>'; }); html += '</table></body></html>';
    const blob = new Blob([html], {type:'text/html'}); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='project_report_'+new Date().toISOString().slice(0,10)+'.html'; a.click(); URL.revokeObjectURL(url);
  });

  qs('#btnPreviewReport') && qs('#btnPreviewReport').addEventListener('click', ()=>{
    const sel = qs('#reportProject').value; const ids = sel==='all'? projects.map(p=>p.id) : [sel];
    const rows = buildReportRows(ids);
    let html = `<html><head><title>Report Preview</title><style>body{font-family:sans-serif;padding:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px}</style></head><body><h2>Project Report (Preview)</h2><table><thead><tr>`;
    rows[0].forEach(h=>html+=`<th>${h}</th>`); html+='</tr></thead><tbody>';
    rows.slice(1).forEach(r=>{ html+='<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>'; }); html+='</tbody></table><div style="margin-top:12px"><button onclick="window.print()">Print / Save as PDF</button></div></body></html>';
    const w = window.open(); w.document.write(html); w.document.close();
  });

  qs('#btnSaveSchedule') && qs('#btnSaveSchedule').addEventListener('click', ()=>{
    const sel = qs('#reportProject').value; const range = qs('#reportRange').value; const entry = {id:Date.now(),project:sel,range,created:nowDate()};
    const arr = JSON.parse(localStorage.getItem('pm_schedules')||'[]'); arr.push(entry); localStorage.setItem('pm_schedules', JSON.stringify(arr)); renderScheduledList(); alert('Schedule saved (local)');
  });
}

// --- Reports ---
function buildReportRows(selectedIds){
  const rows = [['Project ID','Code','Name','Type','Start','End','Progress','Budget','Spent','Location','Client']];
  selectedIds.forEach(id=>{ const p = projects.find(x=>x.id===id); if(!p) return; rows.push([p.id,p.code,p.name,p.type,p.start,p.end,p.progress,p.budget,p.spent,p.location,p.client]); });
  return rows;
}

function renderScheduledList(){ const wrap = qs('#scheduledList'); const arr = JSON.parse(localStorage.getItem('pm_schedules')||'[]'); if(arr.length===0){ wrap.textContent='No scheduled reports.'; return;} wrap.innerHTML = arr.map(a=>`<div class='small'>${a.created} — ${a.project} — ${a.range}</div>`).join(''); }

function renderReportSelectors(){ const sel = qs('#reportProject'); if(!sel) return; sel.innerHTML = '<option value="all">All projects</option>'; projects.forEach(p=>sel.insertAdjacentHTML('beforeend',`<option value='${p.id}'>${p.name}</option>`)); }

function renderQuickSummary(){ const el = qs('#quickSummary'); if(el) el.textContent = `Total projects: ${projects.length} • Export format: CSV / HTML / Printable (PDF via browser)`; }

document.addEventListener('DOMContentLoaded', () => {
  const logo = document.querySelector('.logo');
  if (logo) {
    logo.addEventListener('click', () => {
      qsa('nav.sidebar button').forEach(b => b.classList.remove('active'));
      qsa('nav.sidebar button')[0].classList.add('active'); // Dashboard button
      qsa('main section').forEach(s => s.style.display = s.id === 'dashboard' ? '' : 'none');
      renderAll();
    });
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.querySelector('nav.sidebar');
  const toggleBtn = document.getElementById('toggleSidebar');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  // ... keep your existing code below
});

function renderHealthHistory(project) {
  const wrap = qs('#healthHistory');
  const chart = qs('#healthChart');
  if (!wrap || !chart) return;

  if (!project) {
    wrap.textContent = 'Select a project to view its health history.';
    const ctx = chart.getContext('2d');
    ctx.clearRect(0, 0, chart.width, chart.height);
    return;
  }

  // Filter audit entries for health logs
  const healthLogs = (project.audit || []).filter(a => a.action.startsWith('Health:'));
  if (healthLogs.length === 0) {
    wrap.textContent = 'No health history for this project.';
    const ctx = chart.getContext('2d');
    ctx.clearRect(0, 0, chart.width, chart.height);
    return;
  }

  // Render table
  let html = `<table>
    <thead><tr><th>Date</th><th>Status</th><th>Details</th></tr></thead><tbody>`;
  healthLogs.forEach(log => {
    const [_, status, ...rest] = log.action.split(',');
    html += `<tr>
      <td>${log.ts}</td>
      <td>${status.trim()}</td>
      <td>${rest.join(',').trim()}</td>
    </tr>`;
  });
  html += `</tbody></table>`;
  wrap.innerHTML = html;

  // Prepare data for chart
  const dates = [];
  const budgetData = [];
  const timeData = [];
  const progressData = [];

  healthLogs.forEach(log => {
    const parts = log.action.match(/Budget ([\d.]+)%, Time ([\d.]+)%, Progress (\d+)%/);
    if (parts) {
      dates.push(log.ts);
      budgetData.push(parseFloat(parts[1]));
      timeData.push(parseFloat(parts[2]));
      progressData.push(parseFloat(parts[3]));
    }
  });

  // Draw chart
  const ctx = chart.getContext('2d');
  ctx.clearRect(0, 0, chart.width, chart.height);

  // Chart settings
  const padding = 40;
  const w = chart.width - padding * 2;
  const h = chart.height - padding * 2;
  const maxVal = 100; // % scale
  const stepX = w / Math.max(1, dates.length - 1);

  function drawLine(data, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    data.forEach((val, i) => {
      const x = padding + i * stepX;
      const y = padding + (h - (val / maxVal) * h);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = '#ccc';
  ctx.beginPath();
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, padding + h);
  ctx.lineTo(padding + w, padding + h);
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#555';
  ctx.font = '12px sans-serif';
  ctx.fillText('100%', 5, padding + 5);
  ctx.fillText('0%', 10, padding + h);
  dates.forEach((d, i) => {
    const x = padding + i * stepX;
    ctx.fillText(d, x - 20, padding + h + 15);
  });

  // Lines
  drawLine(budgetData, '#ed6039');  // Flamingo
  drawLine(timeData, '#b07563');    // Santa Fe
  drawLine(progressData, '#636464'); // Corduroy

  // Legend
  ctx.fillStyle = '#000';
  ctx.fillText('Budget %', padding + 10, 15);
  ctx.fillText('Time %', padding + 100, 15);
  ctx.fillText('Progress %', padding + 180, 15);
  ctx.fillStyle = '#ed6039'; ctx.fillRect(padding, 8, 8, 8);
  ctx.fillStyle = '#b07563'; ctx.fillRect(padding + 90, 8, 8, 8);
  ctx.fillStyle = '#636464'; ctx.fillRect(padding + 170, 8, 8, 8);
}


// --- End of app.js ---
// This file contains the main application logic for the Powermason Construction Project Monitoring System.