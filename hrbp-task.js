'use strict';

// ===== SAMPLE DATA =====
const SAMPLE_TASKS = [
  { id:1, name:'Hoàn thiện chính sách lương hoa hồng AM Q2', desc:'Review và cập nhật bảng lương hoa hồng cho AM toàn quốc', priority:'urgent', status:'doing', deadline:'2026-05-20T17:00', owner:'Nguyễn Minh Hà', collab:'Phòng Finance,Phòng OE', dept:'HRBP', note:'Đã họp lần 2, chờ Finance xác nhận ngân sách' },
  { id:2, name:'Tuyển dụng 50 NVGH vùng DBB trước 30/5', desc:'Phối hợp Talent Acquisition mở đợt tuyển gấp 50 nhân viên giao hàng', priority:'urgent', status:'doing', deadline:'2026-05-30T18:00', owner:'Trần Thu Hiền', collab:'TA Team,Vùng DBB', dept:'Tuyển dụng', note:'Đã đăng JD trên 3 kênh, phỏng vấn từ 20/5' },
  { id:3, name:'Báo cáo turnover tháng 4 gửi BOD', desc:'Tổng hợp số liệu nghỉ việc T4, phân tích nguyên nhân và đề xuất giải pháp', priority:'urgent', status:'waiting', deadline:'2026-05-16T09:00', owner:'Lê Thanh Phong', collab:'Data Team,BOD Office', dept:'HRBP', note:'Chờ Data Team xuất báo cáo hệ thống' },
  { id:4, name:'Phối hợp OE review KPI vận hành tháng 5', desc:'Đánh giá KPI NVGH, đề xuất điều chỉnh hệ số hiệu suất', priority:'normal', status:'doing', deadline:'2026-05-31T17:00', owner:'Nguyễn Minh Hà', collab:'Phòng OE,Vùng HCM', dept:'HRBP,OE', note:'' },
  { id:5, name:'Đàm phán hợp đồng bảo hiểm sức khỏe 2026', desc:'Thương lượng với Bảo Việt, Manulife về gói bảo hiểm tập thể', priority:'urgent', status:'todo', deadline:'2026-05-22T16:00', owner:'Phạm Lan Anh', collab:'Legal,Finance', dept:'C&B', note:'Hạn chót ký hợp đồng 25/5' },
  { id:6, name:'Cập nhật quy trình onboarding NVGH mới', desc:'Thiết kế lại flow onboarding 3 ngày đầu, tích hợp hệ thống LMS', priority:'normal', status:'todo', deadline:'2026-06-10T17:00', owner:'Trần Thu Hiền', collab:'L&D Team,IT', dept:'L&D', note:'' },
  { id:7, name:'Khảo sát mức độ hài lòng nhân viên Q2', desc:'Thiết kế và gửi survey toàn công ty 20.000 NV', priority:'later', status:'todo', deadline:'2026-07-01T17:00', owner:'Lê Thanh Phong', collab:'All HRBP', dept:'HRBP', note:'Dự kiến bắt đầu 15/6' },
  { id:8, name:'Xây dựng chương trình đào tạo AM mới', desc:'Module đào tạo 2 tuần cho AM mới tuyển vào', priority:'later', status:'todo', deadline:'2026-07-15T17:00', owner:'Phạm Lan Anh', collab:'L&D,OE', dept:'L&D', note:'' },
  { id:9, name:'Chuẩn bị headcount plan Q3 gửi BOD', desc:'Dự báo nhân sự Q3 theo kế hoạch mở rộng mạng lưới', priority:'normal', status:'todo', deadline:'2026-06-05T17:00', owner:'Nguyễn Minh Hà', collab:'Finance,Strategy', dept:'HRBP', note:'' },
  { id:10, name:'Review policy nghỉ phép & OT năm 2026', desc:'Cập nhật quy định nghỉ phép có lương, OT và bù trừ giờ', priority:'normal', status:'done', deadline:'2026-05-10T17:00', owner:'Lê Thanh Phong', collab:'Legal,HR Ops', dept:'HR Ops', note:'Đã ban hành quyết định 28/4' },
];

// ===== STATE =====
let tasks = [];
let filteredTasks = [];
let sortConfig = { key: 'deadline', asc: true };
let currentView = 'kanban';
let calYear, calMonth;
let dragId = null;
const COLORS = ['#c0392b','#2980b9','#27ae60','#8e44ad','#e67e22','#16a085','#d35400','#2c3e50','#1abc9c','#e74c3c'];
const colorMap = {};
let colorIdx = 0;

// ===== INIT =====
function init() {
  const saved = localStorage.getItem('hrbp_tasks');
  tasks = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(SAMPLE_TASKS));
  const now = new Date();
  calYear = now.getFullYear(); calMonth = now.getMonth();
  updateClock();
  setInterval(updateClock, 1000);
  setInterval(updateCountdowns, 30000);
  applyFilters();
  checkOverdue();
}

function save() { localStorage.setItem('hrbp_tasks', JSON.stringify(tasks)); }

// ===== CLOCK =====
function updateClock() {
  const now = new Date();
  document.getElementById('clockTime').textContent = now.toLocaleTimeString('vi-VN');
  document.getElementById('clockDate').textContent = now.toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'});
}

// ===== DARK MODE =====
function toggleDark() {
  const h = document.documentElement;
  const isDark = h.getAttribute('data-theme') === 'dark';
  h.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('darkToggle').innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
}

// ===== FILTERS =====
function applyFilters() {
  const fp = document.getElementById('filterPriority').value;
  const fs = document.getElementById('filterStatus').value;
  const sq = document.getElementById('searchBox').value.toLowerCase();
  filteredTasks = tasks.filter(t =>
    (!fp || t.priority === fp) &&
    (!fs || t.status === fs) &&
    (!sq || t.name.toLowerCase().includes(sq) || (t.owner||'').toLowerCase().includes(sq))
  );
  renderAll();
}

function renderAll() {
  updateHeaderStats();
  updateKPIs();
  renderKanban();
  renderList();
  renderCalendar();
}

// ===== HEADER STATS =====
function updateHeaderStats() {
  const now = new Date();
  const today = now.toDateString();
  const overdue = tasks.filter(t => t.status !== 'done' && new Date(t.deadline) < now).length;
  const todayCount = tasks.filter(t => t.status !== 'done' && new Date(t.deadline).toDateString() === today).length;
  document.getElementById('numTotal').textContent   = tasks.length;
  document.getElementById('numOverdue').textContent = overdue;
  document.getElementById('numToday').textContent   = todayCount;
}

// ===== KPI CARDS =====
function updateKPIs() {
  const now = new Date();
  const urgent = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done');
  const normal  = tasks.filter(t => t.priority === 'normal'  && t.status !== 'done');
  const later   = tasks.filter(t => t.priority === 'later'   && t.status !== 'done');
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const done = tasks.filter(t => t.status === 'done' && new Date(t.deadline) >= weekAgo);
  const overdueU = urgent.filter(t => new Date(t.deadline) < now).length;

  document.getElementById('kpiUrgent').textContent    = urgent.length;
  document.getElementById('kpiNormal').textContent    = normal.length;
  document.getElementById('kpiLater').textContent     = later.length;
  document.getElementById('kpiDone').textContent      = done.length;
  document.getElementById('kpiUrgentSub').textContent = overdueU > 0 ? `⚠️ ${overdueU} quá hạn` : 'Đang theo dõi';
  const nextNormal = normal.sort((a,b) => new Date(a.deadline) - new Date(b.deadline))[0];
  document.getElementById('kpiNormalSub').textContent = nextNormal ? 'Hạn: ' + fmtDate(nextNormal.deadline) : 'Không có';
}

// ===== KANBAN =====
function renderKanban() {
  ['urgent','normal','later'].forEach(p => {
    const list = filteredTasks.filter(t => t.priority === p && t.status !== 'done');
    document.getElementById('badge-'+p).textContent = list.length;
    document.getElementById('cards-'+p).innerHTML = list.map(t => cardHTML(t)).join('');
  });
  bindCardEvents();
}

function cardHTML(t) {
  const now = new Date();
  const dl  = new Date(t.deadline);
  const over = dl < now && t.status !== 'done';
  const diffMs = dl - now;
  const diffH  = diffMs / 3600000;
  let cdClass = 'countdown-ok', cdTxt = '';
  if (over) { cdClass = 'countdown-over'; cdTxt = 'QUÁ HẠN!'; }
  else if (diffH < 24) { cdClass = 'countdown-warn'; cdTxt = `Còn ${Math.ceil(diffH)}h`; }
  else { cdTxt = `Còn ${Math.ceil(diffH/24)} ngày`; }

  const collabs = (t.collab||'').split(',').filter(Boolean);
  const chips = collabs.map(c => `<span class="avatar-chip" style="background:${getColor(c.trim())}">${c.trim().split(' ').slice(-1)[0]}</span>`).join('');
  const prog = t.status === 'doing' ? `<div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:50%"></div></div>` : '';

  return `<div class="task-card ${over?'overdue-card':''}" draggable="true"
    data-id="${t.id}" ondragstart="dragStart(event,${t.id})" onclick="showDetail(${t.id})">
    <div class="card-title">${t.name}</div>
    <div class="card-meta">
      <div class="card-deadline ${over?'deadline-urgent':''}">
        <i class="fa-regular fa-clock"></i> ${fmtDate(t.deadline)}
        <span class="card-countdown ${cdClass}">${cdTxt}</span>
      </div>
      <div>${statusTag(t.status)}</div>
      ${t.owner ? `<div><i class="fa-solid fa-user" style="font-size:.7rem"></i> ${t.owner}</div>` : ''}
    </div>
    ${prog}
    ${chips ? `<div class="card-collab">${chips}</div>` : ''}
    <div class="card-actions" onclick="event.stopPropagation()">
      <button class="btn btn-ghost btn-sm" onclick="openEditForm(${t.id})"><i class="fa-solid fa-pen"></i></button>
      <button class="btn btn-green btn-sm" onclick="markDone(${t.id})"><i class="fa-solid fa-check"></i></button>
      <button class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="deleteTask(${t.id})"><i class="fa-solid fa-trash"></i></button>
    </div>
  </div>`;
}

function bindCardEvents() {}

// ===== LIST VIEW =====
function renderList() {
  const sorted = [...filteredTasks].sort((a,b) => {
    let va = a[sortConfig.key]||'', vb = b[sortConfig.key]||'';
    if (sortConfig.key === 'deadline') { va = new Date(va); vb = new Date(vb); }
    return sortConfig.asc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
  });
  const now = new Date();
  document.getElementById('listBody').innerHTML = sorted.map(t => {
    const over = new Date(t.deadline) < now && t.status !== 'done';
    const collabs = (t.collab||'').split(',').filter(Boolean).map(c =>
      `<span class="avatar-chip" style="background:${getColor(c.trim())};font-size:.68rem">${c.trim()}</span>`
    ).join(' ');
    return `<tr class="${over?'overdue-row':''}" onclick="showDetail(${t.id})" style="cursor:pointer">
      <td><strong>${t.name}</strong>${t.dept?`<br><span style="font-size:.72rem;color:var(--muted)">${t.dept}</span>`:''}</td>
      <td><span class="priority-tag p-${t.priority}">${pLabel(t.priority)}</span></td>
      <td>${statusTag(t.status)}</td>
      <td style="${over?'color:var(--red);font-weight:700':''}"><i class="fa-regular fa-clock"></i> ${fmtDate(t.deadline)}</td>
      <td>${t.owner||'—'}</td>
      <td>${collabs||'—'}</td>
      <td onclick="event.stopPropagation()" style="white-space:nowrap">
        <button class="btn btn-ghost btn-sm" onclick="openEditForm(${t.id})"><i class="fa-solid fa-pen"></i> Sửa</button>
        <button class="btn btn-green btn-sm" onclick="markDone(${t.id})"><i class="fa-solid fa-check"></i></button>
        <button class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="deleteTask(${t.id})"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

function sortTable(key) {
  if (sortConfig.key === key) sortConfig.asc = !sortConfig.asc;
  else { sortConfig.key = key; sortConfig.asc = true; }
  renderList();
}

// ===== CALENDAR =====
function renderCalendar() {
  const title = new Date(calYear, calMonth, 1).toLocaleDateString('vi-VN',{month:'long',year:'numeric'});
  document.getElementById('calTitle').textContent = title.charAt(0).toUpperCase() + title.slice(1);
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth+1, 0).getDate();
  const daysInPrev  = new Date(calYear, calMonth, 0).getDate();
  const today = new Date().toDateString();
  let html = '';
  const total = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  for (let i = 0; i < total; i++) {
    let day, month = calMonth, year = calYear, other = false;
    if (i < firstDay) { day = daysInPrev - firstDay + i + 1; month--; other = true; if(month<0){month=11;year--;} }
    else if (i >= firstDay + daysInMonth) { day = i - firstDay - daysInMonth + 1; month++; other = true; if(month>11){month=0;year++;} }
    else { day = i - firstDay + 1; }

    const dateStr = new Date(year, month, day).toDateString();
    const isToday = dateStr === today;
    const dayTasks = tasks.filter(t => new Date(t.deadline).toDateString() === dateStr);
    const dots = dayTasks.map(t =>
      `<span class="cal-task-dot dot-${t.priority}" title="${t.name}" onclick="showDetail(${t.id})">${t.name}</span>`
    ).join('');
    html += `<div class="cal-day${other?' other-month':''}${isToday?' today':''}">
      <div class="cal-day-num">${day}</div>${dots}</div>`;
  }
  document.getElementById('calGrid').innerHTML = html;
}

function prevMonth() { calMonth--; if(calMonth<0){calMonth=11;calYear--;} renderCalendar(); }
function nextMonth() { calMonth++; if(calMonth>11){calMonth=0;calYear++;} renderCalendar(); }

// ===== DRAG & DROP =====
function dragStart(e, id) { dragId = id; e.target.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; }
function dragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
function drop(e, priority) {
  e.preventDefault();
  if (!dragId) return;
  const t = tasks.find(x => x.id === dragId);
  if (t) { t.priority = priority; save(); applyFilters(); }
  document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
  dragId = null;
}

// ===== FORM =====
function openAddForm() {
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').innerHTML = '<i class="fa-solid fa-plus"></i> Thêm Công Việc';
  document.getElementById('taskForm').reset();
  openModal('taskModal');
}

function openEditForm(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  document.getElementById('editId').value = id;
  document.getElementById('formTitle').innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Sửa Công Việc';
  document.getElementById('fName').value     = t.name;
  document.getElementById('fDesc').value     = t.desc||'';
  document.getElementById('fPriority').value = t.priority;
  document.getElementById('fStatus').value   = t.status;
  document.getElementById('fDeadline').value = t.deadline;
  document.getElementById('fDept').value     = t.dept||'';
  document.getElementById('fOwner').value    = t.owner||'';
  document.getElementById('fCollab').value   = t.collab||'';
  document.getElementById('fNote').value     = t.note||'';
  openModal('taskModal');
}

function saveTask(e) {
  e.preventDefault();
  const id = document.getElementById('editId').value;
  const task = {
    id: id ? parseInt(id) : (Math.max(0, ...tasks.map(t=>t.id)) + 1),
    name:     document.getElementById('fName').value.trim(),
    desc:     document.getElementById('fDesc').value.trim(),
    priority: document.getElementById('fPriority').value,
    status:   document.getElementById('fStatus').value,
    deadline: document.getElementById('fDeadline').value,
    dept:     document.getElementById('fDept').value.trim(),
    owner:    document.getElementById('fOwner').value.trim(),
    collab:   document.getElementById('fCollab').value.trim(),
    note:     document.getElementById('fNote').value.trim(),
  };
  if (id) { const i = tasks.findIndex(t => t.id === parseInt(id)); if(i>=0) tasks[i] = task; }
  else tasks.push(task);
  save(); closeModal('taskModal'); applyFilters();
}

// ===== DETAIL POPUP =====
function showDetail(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  const now = new Date();
  const over = new Date(t.deadline) < now && t.status !== 'done';
  document.getElementById('dtTitle').textContent = t.name;
  const collabs = (t.collab||'').split(',').filter(Boolean).map(c =>
    `<span class="avatar-chip" style="background:${getColor(c.trim())}">${c.trim()}</span>`
  ).join(' ');
  document.getElementById('dtBody').innerHTML = `
    <div class="dt-section">
      ${over ? '<div style="color:var(--red);font-weight:700;font-size:.85rem;margin-bottom:8px">⚠️ CÔNG VIỆC QUÁ HẠN!</div>' : ''}
      <div class="dt-row"><span class="dt-key">Mô tả</span><span class="dt-val">${t.desc||'—'}</span></div>
      <div class="dt-row"><span class="dt-key">Ưu tiên</span><span class="dt-val"><span class="priority-tag p-${t.priority}">${pLabel(t.priority)}</span></span></div>
      <div class="dt-row"><span class="dt-key">Trạng thái</span><span class="dt-val">${statusTag(t.status)}</span></div>
      <div class="dt-row"><span class="dt-key">Deadline</span><span class="dt-val" style="${over?'color:var(--red);font-weight:700':''}">${fmtDate(t.deadline)}</span></div>
      <div class="dt-row"><span class="dt-key">Phòng ban</span><span class="dt-val">${t.dept||'—'}</span></div>
      <div class="dt-row"><span class="dt-key">Người phụ trách</span><span class="dt-val">${t.owner||'—'}</span></div>
      <div class="dt-row"><span class="dt-key">Người phối hợp</span><span class="dt-val">${collabs||'—'}</span></div>
      <div class="dt-row"><span class="dt-key">Ghi chú</span><span class="dt-val">${t.note||'—'}</span></div>
    </div>
    <div class="dt-section">
      <div style="font-size:.8rem;font-weight:700;color:var(--text-mid);margin-bottom:10px">Cập nhật trạng thái nhanh:</div>
      <div class="quick-status-row">
        ${['todo','doing','waiting','done'].map(s =>
          `<button class="qbtn ${t.status===s?'active':''}" onclick="quickStatus(${id},'${s}')">${sLabel(s)}</button>`
        ).join('')}
      </div>
    </div>`;
  document.getElementById('dtActions').innerHTML = `
    <button class="btn btn-ghost" onclick="closeModal('detailModal')">Đóng</button>
    <button class="btn btn-ghost" onclick="closeModal('detailModal');openEditForm(${id})"><i class="fa-solid fa-pen"></i> Sửa</button>
    <button class="btn btn-red" onclick="deleteTask(${id});closeModal('detailModal')"><i class="fa-solid fa-trash"></i> Xóa</button>`;
  openModal('detailModal');
}

function quickStatus(id, status) {
  const t = tasks.find(x => x.id === id);
  if (t) { t.status = status; save(); applyFilters(); showDetail(id); }
}

// ===== ACTIONS =====
function markDone(id) {
  const t = tasks.find(x => x.id === id);
  if (t) { t.status = 'done'; save(); applyFilters(); }
}
function deleteTask(id) {
  if (!confirm('Xóa công việc này?')) return;
  tasks = tasks.filter(x => x.id !== id);
  save(); applyFilters();
}

// ===== OVERDUE CHECK =====
function checkOverdue() {
  const now = new Date();
  const overdue = tasks.filter(t => t.status !== 'done' && new Date(t.deadline) < now);
  if (overdue.length > 0) {
    document.getElementById('overdueMsg').textContent =
      `Có ${overdue.length} công việc đã quá hạn: ${overdue.slice(0,3).map(t=>t.name).join(', ')}${overdue.length>3?'...':''}`;
    openModal('overdueModal');
  }
}

function updateCountdowns() { applyFilters(); }

// ===== EXPORT CSV =====
function exportCSV() {
  const headers = ['ID','Tên CV','Ưu tiên','Trạng thái','Deadline','Người phụ trách','Phối hợp','Phòng ban','Ghi chú'];
  const rows = tasks.map(t => [t.id,t.name,pLabel(t.priority),sLabel(t.status),t.deadline,t.owner,t.collab,t.dept,t.note]
    .map(v => `"${(v||'').replace(/"/g,'""')}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `HRBP_Tasks_${new Date().toLocaleDateString('vi-VN').replace(/\//g,'-')}.csv`;
  a.click();
}

// ===== VIEW SWITCH =====
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view-area').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.vbtn').forEach(el => el.classList.remove('active'));
  document.getElementById('view-'+view).classList.add('active');
  document.getElementById('vbtn-'+view).classList.add('active');
}

// ===== MODAL =====
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
window.onclick = e => { if(e.target.classList.contains('modal-backdrop')) e.target.style.display='none'; };

// ===== HELPERS =====
function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s);
  return d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'}) + ' ' +
         d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
}
function pLabel(p) { return {urgent:'🔴 Gấp',normal:'🟡 Chưa gấp',later:'🔵 Lên lịch sau'}[p]||p; }
function sLabel(s) { return {todo:'Chưa làm',doing:'Đang làm',waiting:'Chờ phối hợp',done:'Hoàn thành'}[s]||s; }
function statusTag(s) {
  const cls = {todo:'s-todo',doing:'s-doing',waiting:'s-waiting',done:'s-done'}[s]||'s-todo';
  return `<span class="status-tag ${cls}">${sLabel(s)}</span>`;
}
function getColor(name) {
  if (!colorMap[name]) { colorMap[name] = COLORS[colorIdx % COLORS.length]; colorIdx++; }
  return colorMap[name];
}

// ===== START =====
document.addEventListener('DOMContentLoaded', init);
