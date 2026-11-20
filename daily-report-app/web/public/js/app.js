// ============================================
// 日报与周报管理工具 v1.5
// 前端交互逻辑
// ============================================
// ===== 工具函数 =====
function formatDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function todayStr() { return formatDate(new Date()); }
function escapeHtml(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function errorMessage(error, fallback) {
  if (error && error.name === 'AbortError') return '请求超时，请稍后重试';
  return error && error.message ? error.message : fallback;
}

function setFeedback(target, message, type) {
  var el = typeof target === 'string' ? document.getElementById(target) : target;
  if (!el) return;
  el.textContent = message || '';
  el.className = 'form-feedback' + (message && type ? ' is-' + type : '');
}

function setButtonBusy(button, busy, busyLabel) {
  if (!button) return;
  if (busy) {
    button.dataset.idleLabel = button.textContent;
    button.textContent = busyLabel || '处理中...';
  } else if (button.dataset.idleLabel) {
    button.textContent = button.dataset.idleLabel;
    delete button.dataset.idleLabel;
  }
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
}

function notify(message, type) {
  var region = document.getElementById('toastRegion');
  if (!region || !message) return;
  region.textContent = message;
  region.className = 'toast-region is-visible is-' + (type || 'info');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(function() {
    region.classList.remove('is-visible');
  }, 2800);
}

function markFieldInvalid(id, invalid) {
  var field = document.getElementById(id);
  if (!field) return;
  field.classList.toggle('is-invalid', !!invalid);
  field.setAttribute('aria-invalid', String(!!invalid));
}

function calcHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (isNaN(sh)||isNaN(sm)||isNaN(eh)||isNaN(em)) return 0;
  const m = (eh*60+em) - (sh*60+sm);
  return m <= 0 ? 0 : Math.round(m / 60 * 100) / 100;
}

function getWeekMonday(d) {
  const wd = new Date(d); const day = wd.getDay();
  wd.setDate(wd.getDate() - (day === 0 ? 6 : day - 1)); return wd;
}
function getWeekEnd(m) { const e = new Date(m); e.setDate(e.getDate() + 5); return e; }

function weekLabel(m) {
  const s = m, e = getWeekEnd(m);
  return s.getFullYear()+'年第'+getWeekNumber(s)+'周('+(s.getMonth()+1)+'.'+s.getDate()+'-'+(e.getMonth()+1)+'.'+e.getDate()+')';
}
function getWeekNumber(d) { const s = new Date(d.getFullYear(),0,1); return Math.ceil(((d-s)/86400000 + s.getDay() + 1) / 7); }

function statusClass(st) {
    const m = { '已完成':'status-completed','开展中':'status-progress','部分完成':'status-partial','未完成':'status-incomplete','已暂停':'status-paused','已取消':'status-cancelled' };
  return m[st]||'status-default';
}

function timelineAccent(startTime, idx) {
  if (startTime) {
    const h = parseInt(String(startTime).split(':')[0], 10);
    if (!isNaN(h)) {
      if (h < 11) return '#2f6f4f';
      if (h < 13) return '#356cb8';
      if (h < 16) return '#a56a2a';
      if (h < 19) return '#7259a7';
      return '#4e8e8b';
    }
  }
  const palette = ['#2f6f4f','#356cb8','#a56a2a','#7259a7','#4e8e8b'];
  return palette[idx % palette.length];
}

function timeToMinutes(value) {
  const parts = String(value || '').split(':').map(Number);
  return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) ? parts[0] * 60 + parts[1] : null;
}

function layoutTimeline(records) {
  var previousEnd = null;
  return records.map(function(r, idx) {
    const start = timeToMinutes(r.startTime);
    const gapMinutes = previousEnd !== null && start !== null ? Math.max(0, start - previousEnd) : 0;
    previousEnd = timeToMinutes(r.endTime);
    return { r: r, idx: idx, gap: Math.min(48, 12 + gapMinutes * 0.18) };
  });
}

function buildTimelineItem(item) {
  const r = item.r;
  const idx = item.idx;
  const accent = timelineAccent(r.startTime, idx);
  const project = escapeHtml(r.project || r.summary || '未命名工作');
  const meta = [r.category, r.summary].filter(Boolean).map(function(value) {
    return '<span>' + escapeHtml(value) + '</span>';
  }).join('');
  const status = r.status ? '<span class="record-status ' + statusClass(r.status) + '">' + escapeHtml(r.status) + '</span>' : '';
  const note = r.note ? '<p class="record-note">' + escapeHtml(r.note) + '</p>' : '';
  return '<article class="record-item timeline-item" data-id="' + escapeHtml(r.id) + '" style="--timeline-color:' + accent + ';--timeline-gap:' + item.gap + 'px">' +
    '<div class="timeline-time">' + escapeHtml(r.startTime || '') + '<span>' + escapeHtml(r.endTime || '') + '</span></div>' +
    '<span class="timeline-node" aria-hidden="true"></span>' +
    '<div class="record-body">' +
      '<div class="record-topline"><strong class="record-project">' + project + '</strong><span class="record-hours">' + escapeHtml(r.hours || 0) + ' h</span></div>' +
      '<div class="record-meta">' + meta + status + '</div>' +
      '<p class="record-content">' + escapeHtml(r.content || '（无工作内容）') + '</p>' +
      note +
      '<div class="record-actions">' +
        '<button class="record-action" type="button" data-entry-action="edit">编辑</button>' +
        '<button class="record-action delete" type="button" data-entry-action="delete">删除</button>' +
      '</div>' +
    '</div>' +
  '</article>';
}

// ===== API =====
async function api(path, opts = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(function() { controller.abort(); }, 12000);
  try {
    const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts, signal: controller.signal });
    const data = await res.json().catch(function() { return {}; });
    if (!res.ok) throw new Error(data.message || data.error || ('请求失败（' + res.status + '）'));
    return data;
  } finally {
    clearTimeout(timeout);
  }
}
var tasks = [];
var editingTaskId = null;
var tasksLoaded = false;
var tasksLoadPromise = null;

function nearestProgress(value) {
  return [0, 25, 50, 75, 100].reduce(function(best, item) {
    return Math.abs(item - value) < Math.abs(best - value) ? item : best;
  }, 0);
}

function setProgressSlider(slider, value, snapping) {
  if (!slider) return;
  var v = Math.max(0, Math.min(100, Number(value) || 0));
  if (snapping) {
    v = nearestProgress(v);
    slider.classList.add('is-snapping');
    setTimeout(function() { slider.classList.remove('is-snapping'); }, 420);
  }
  slider.dataset.value = String(v);
  slider.setAttribute('aria-valuenow', String(Math.round(v)));
  slider.querySelector('.progress-slider-fill').style.width = v + '%';
  slider.querySelector('.progress-slider-thumb').style.left = v + '%';
  slider.querySelector('.progress-slider-value').textContent = Math.round(v) + '%';
}

function getProgressSliderValue(id) {
  return nearestProgress(document.getElementById(id).dataset.value || 0);
}

function initProgressSlider(id) {
  var slider = document.getElementById(id);
  if (!slider) return;
  var dragging = false;
  function setFromEvent(e, snapping) {
    var rail = slider.querySelector('.progress-slider-rail');
    var rect = rail.getBoundingClientRect();
    var percent = rect.width ? (e.clientX - rect.left) / rect.width * 100 : 0;
    setProgressSlider(slider, percent, snapping);
  }
  slider.addEventListener('pointerdown', function(e) {
    dragging = true;
    slider.setPointerCapture(e.pointerId);
    setFromEvent(e, false);
  });
  slider.addEventListener('pointermove', function(e) {
    if (dragging) setFromEvent(e, false);
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    setFromEvent(e, true);
  }
  slider.addEventListener('pointerup', endDrag);
  slider.addEventListener('pointercancel', endDrag);
  slider.addEventListener('keydown', function(e) {
    var current = getProgressSliderValue(id);
    var next = current;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - 25;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + 25;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 100;
    else return;
    e.preventDefault();
    setProgressSlider(slider, next, true);
  });
  setProgressSlider(slider, slider.dataset.value || 0, true);
}

function taskLabel(task) {
  return task.title + (task.progress ? '（' + task.progress + '%）' : '');
}

function selectedTask() {
  var id = document.getElementById('inputTask').value;
  return tasks.find(function(t) { return t.id === id; }) || null;
}

function renderTaskOptions() {
  var sel = document.getElementById('inputTask');
  if (!sel) return;
  var old = sel.value;
  var pending = tasks.filter(function(t) { return t.status !== 'completed'; });
  sel.innerHTML = '<option value="">不关联任务</option>' + pending.map(function(t) {
    return '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(taskLabel(t)) + '</option>';
  }).join('');
  if (pending.some(function(t) { return t.id === old; })) sel.value = old;
}

async function loadTasks(force) {
  if (tasksLoadPromise) return tasksLoadPromise;
  if (tasksLoaded && !force) {
    renderTaskOptions();
    renderTasks();
    return tasks;
  }
  tasksLoadPromise = api('/api/tasks').then(function(d) {
    tasks = d.tasks || [];
    tasksLoaded = true;
    renderTaskOptions();
    renderTasks();
    return tasks;
  }).catch(function(e) {
    setFeedback('taskFormStatus', errorMessage(e, '任务加载失败'), 'error');
    return tasks;
  }).finally(function() {
    tasksLoadPromise = null;
  });
  return tasksLoadPromise;
}

function renderTasks() {
  var dash = document.getElementById('taskDashboard');
  if (!dash) return;
  var total = tasks.length;
  var done = tasks.filter(function(t) { return t.status === 'completed'; }).length;
  var pending = total - done;
  var important = tasks.filter(function(t) { return t.priority === 'important'; }).length;
  var urgent = tasks.filter(function(t) { return t.priority === 'urgent'; }).length;
  dash.innerHTML = [
    ['总任务数', total, 'is-info'],
    ['未完成', pending, 'is-warning'],
    ['已完成', done, 'is-success'],
    ['重要任务', important, 'is-selected'],
    ['紧急任务', urgent, 'is-error']
  ].map(function(item) {
    return '<div class="task-stat ' + item[2] + '"><div class="task-stat-value">' + item[1] + '</div><div class="task-stat-label">' + item[0] + '</div></div>';
  }).join('');

  renderTaskList('pendingTaskList', tasks.filter(function(t) { return t.status !== 'completed'; }));
  renderTaskList('completedTaskList', tasks.filter(function(t) { return t.status === 'completed'; }));
}

function priorityText(value) {
  return value === 'urgent' ? '紧急' : (value === 'important' ? '重要' : '普通');
}

function renderTaskList(id, list) {
  var el = document.getElementById(id);
  if (!el) return;
  if (!list.length) {
    el.innerHTML = '<div class="empty-state"><p>暂无任务</p></div>';
    return;
  }
  el.innerHTML = list.map(function(t) {
    return '<div class="task-item">' +
      '<div class="task-main">' +
        '<div class="task-title">' + escapeHtml(t.title) + '</div>' +
        '<div class="task-meta">' +
          (t.project ? '<span>' + escapeHtml(t.project) + '</span>' : '') +
          (t.category ? '<span>' + escapeHtml(t.category) + '</span>' : '') +
          '<span class="task-priority priority-' + escapeHtml(t.priority || 'normal') + '">' + priorityText(t.priority) + '</span>' +
          '<span>' + (t.progress || 0) + '%</span>' +
        '</div>' +
        (t.description ? '<div class="task-desc">' + escapeHtml(t.description) + '</div>' : '') +
      '</div>' +
      '<div class="record-actions">' +
        '<button class="btn-icon" onclick="editTask(\'' + t.id + '\')" title="编辑">&#9998;</button>' +
        '<button class="btn-icon danger" onclick="deleteTask(\'' + t.id + '\')" title="删除">&#10005;</button>' +
      '</div>' +
    '</div>';
  }).join('');
}
// ===== 页签切换 =====
function loadTabData(tabName) {
  if (tabName === 'daily') renderDailySummary();
  else if (tabName === 'weekly') renderWeeklySummary();
  else if (tabName === 'text') renderTextReport();
  else if (tabName === 'tasks') loadTasks();
  else if (tabName === 'settings' && typeof loadSettings === 'function') loadSettings();
  else if (tabName === 'entry') {
    loadEntryRecords();
    Promise.all([loadProjects(), loadCategories(), loadTasks()]);
  }
}

function activateTab(tabName) {
  var newView = document.getElementById('view-' + tabName);
  if (!newView || newView.classList.contains('active')) return;
  var oldView = document.querySelector('.tab-content.active');
  document.querySelectorAll('.tab-btn').forEach(function(button) {
    var selected = button.dataset.tab === tabName;
    button.classList.toggle('active', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (oldView) {
    oldView.style.display = 'none';
    oldView.classList.remove('active', 'tab-enter');
  }
  newView.style.display = tabName === 'entry' || tabName === 'text' ? 'flex' : 'block';
  newView.classList.add('active', 'tab-enter');
  setTimeout(function() { newView.classList.remove('tab-enter'); }, 180);
  loadTabData(tabName);
}

document.querySelectorAll('.tab-btn').forEach(function(button) {
  if (button.classList.contains('active')) button.setAttribute('aria-current', 'page');
  button.addEventListener('click', function() { activateTab(button.dataset.tab); });
});

function updateHeaderDate() {
  const n = new Date();
  document.getElementById('headerDate').textContent = n.toLocaleDateString('zh-CN', { year:'numeric', month:'long', day:'numeric', weekday:'long' });
}
updateHeaderDate();

// ===== 分类管理 =====
async function loadProjects() {
  try {
    const d = await api('/api/projects');
    const dl = document.getElementById('projectList');
    dl.innerHTML = d.projects.map(p => '<option value="' + escapeHtml(p) + '">').join('');
  } catch(e) { console.log(e); }
}

async function loadCategories() {
  try {
    const d = await api('/api/categories');
    const dl = document.getElementById('categoryList');
    dl.innerHTML = d.categories.map(c => '<option value="' + escapeHtml(c) + '">').join('');
  } catch(e) { console.log(e); }
}

document.getElementById('btnAddProject').addEventListener('click', async () => {
  const inp = document.getElementById('inputProject');
  const project = inp.value.trim();
  if (!project) {
    markFieldInvalid('inputProject', true);
    setFeedback('entryFormStatus', '请先输入工作项目', 'warning');
    inp.focus();
    return;
  }
  const button = document.getElementById('btnAddProject');
  setButtonBusy(button, true, '添加中');
  try {
    const d = await api('/api/projects', { method:'POST', body: JSON.stringify({ project }) });
    if (d.success) {
      await loadProjects();
      inp.value = project;
      notify('工作项目已加入选项', 'success');
    }
  } catch(e) {
    setFeedback('entryFormStatus', '项目添加失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
  }
});

document.getElementById('btnAddCategory').addEventListener('click', async () => {
  const inp = document.getElementById('inputCategory');
  const cat = inp.value.trim();
  if (!cat) {
    markFieldInvalid('inputCategory', true);
    setFeedback('entryFormStatus', '请先输入工作分类', 'warning');
    inp.focus();
    return;
  }
  const button = document.getElementById('btnAddCategory');
  setButtonBusy(button, true, '添加中');
  try {
    const d = await api('/api/categories', { method:'POST', body: JSON.stringify({ category: cat }) });
    if (d.success) {
      await loadCategories();
      // 重新设置输入
inp.value = cat;
      notify('工作分类已加入选项', 'success');
    }
  } catch(e) {
    setFeedback('entryFormStatus', '分类添加失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
  }
});

// ===== 时间自动计算 =====
function updateHoursDisplay() {
  const start = document.getElementById('inputStart').value;
  const end = document.getElementById('inputEnd').value;
  const h = calcHours(start, end);
  document.getElementById('inputHoursDisplay').textContent = h + ' h';
}
document.getElementById('inputStart').addEventListener('input', updateHoursDisplay);
document.getElementById('inputEnd').addEventListener('input', updateHoursDisplay);
document.getElementById('inputTask').addEventListener('change', function() {
  var task = selectedTask();
  setProgressSlider(document.getElementById('inputTaskProgress'), task ? task.progress : 0, true);
});

// ===== 日报填写 =====
let entryDate = todayStr();
const entryInput = document.getElementById('entryDate');
let currentEntryRecords = [];
let entryLoadSeq = 0;
let entrySaving = false;
const entryTemplates = {
  daily: { name: '日报', start: '08:30', end: '08:45' },
  weekly: { name: '周报', start: '10:00', end: '11:00' },
  meeting: { name: '周例会', start: '11:00', end: '12:00' }
};

document.getElementById('inputTemplate').addEventListener('change', function() {
  if (eid || entrySaving) return;
  const template = entryTemplates[this.value];
  if (!template) return;
  document.getElementById('inputProject').value = '公司内部';
  ['inputCategory', 'inputSummary', 'inputContent'].forEach(function(id) {
    document.getElementById(id).value = template.name;
  });
  document.getElementById('inputStart').value = template.start;
  document.getElementById('inputEnd').value = template.end;
  document.getElementById('inputStatus').value = '已完成';
  document.getElementById('inputNote').value = '';
  document.getElementById('inputTask').value = '';
  setProgressSlider(document.getElementById('inputTaskProgress'), 0, true);
  ['inputProject', 'inputCategory', 'inputSummary', 'inputContent', 'inputEnd'].forEach(function(id) {
    markFieldInvalid(id, false);
  });
  this.value = '';
  setFeedback('entryFormStatus', '', '');
  updateHoursDisplay();
});

function setEntrySaving(saving) {
  entrySaving = saving;
  ['entryDate', 'entryPrevDay', 'entryNextDay', 'entryToday', 'btnModifyRecord', 'btnCancelEdit'].forEach(function(id) {
    document.getElementById(id).disabled = saving;
  });
  document.getElementById('btnAddRecord').disabled = saving || !!eid;
  document.getElementById('inputTemplate').disabled = saving || !!eid;
}

function fillNextEntryTime(records) {
  const latestEnd = records.reduce(function(latest, record) {
    const minutes = timeToMinutes(record.endTime);
    return minutes === null ? latest : Math.max(latest, minutes);
  }, -1);
  if (latestEnd < 0) return '当日没有可用的结束时间，未更新起止时间';
  const formatTime = minutes => String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  document.getElementById('inputStart').value = formatTime(latestEnd);
  document.getElementById('inputEnd').value = latestEnd + 30 < 24 * 60 ? formatTime(latestEnd + 30) : '';
  updateHoursDisplay();
  return latestEnd + 30 < 24 * 60 ? '' : '下一条记录的结束时间将达到次日，请调整日期或起止时间';
}

async function finishEntrySave(record, message) {
  if (entryInput.value !== record.date) return;
  cancelEdit();
  const [records] = await Promise.all([loadEntryRecords(), loadProjects(), loadCategories(), loadTasks(true)]);
  if (entryInput.value !== record.date) return;
  // A failed or superseded reload must not use the previous day's cached list.
  const warning = records ? fillNextEntryTime(records) : '当日记录重新读取失败，未更新起止时间，请刷新后重试';
  setFeedback('entryFormStatus', message + (warning ? '，但' + warning : ''), warning ? 'warning' : 'success');
  notify(message, 'success');
}

document.getElementById('entryRecordList').addEventListener('click', function(event) {
  var button = event.target.closest('[data-entry-action]');
  var body = event.target.closest('.record-body');
  var item = (button || body) && (button || body).closest('.record-item');
  if (!item) return;
  if (!button || button.dataset.entryAction === 'edit') populateEdit(item.dataset.id);
  if (button && button.dataset.entryAction === 'delete') deleteRecord(item.dataset.id);
});
entryInput.value = entryDate;

document.getElementById('entryPrevDay').addEventListener('click', () => {
  const d = new Date(entryInput.value); d.setDate(d.getDate() - 1);
  entryInput.value = formatDate(d); entryDate = entryInput.value;
  loadEntryRecords();
});
document.getElementById('entryNextDay').addEventListener('click', () => {
  const d = new Date(entryInput.value); d.setDate(d.getDate() + 1);
  entryInput.value = formatDate(d); entryDate = entryInput.value;
  loadEntryRecords();
});
document.getElementById('entryToday').addEventListener('click', () => {
  entryInput.value = todayStr(); entryDate = entryInput.value;
  loadEntryRecords();
});
entryInput.addEventListener('change', () => { entryDate = entryInput.value; loadEntryRecords(); });

function entryDateLabel(value) {
  const parts = String(value || '').split('-');
  if (parts.length !== 3) return value || '';
  return Number(parts[1]) + '月' + Number(parts[2]) + '日';
}

function updateEntrySummary(records) {
  const totalHours = records.reduce(function(total, record) {
    const hours = Number(record.hours);
    return total + (Number.isFinite(hours) ? hours : calcHours(record.startTime, record.endTime));
  }, 0);
  const hoursText = totalHours.toFixed(2) + ' h';
  document.getElementById('entryDayHours').textContent = hoursText;
  document.getElementById('entryTimelineHours').textContent = hoursText;
  document.getElementById('entryTimelineDate').textContent = entryDateLabel(entryDate);
}

async function loadEntryRecords() {
  const seq = ++entryLoadSeq;
  const date = entryDate;
  const list = document.getElementById('entryRecordList');
  list.setAttribute('aria-busy', 'true');
  try {
    const d = await api('/api/records?date=' + date);
    if (seq !== entryLoadSeq || date !== entryDate) return null;
    currentEntryRecords = d.records || [];
    updateEntrySummary(d.records);
    document.getElementById('entryCount').textContent = d.records.length + ' 条记录';
    if (d.records.length === 0) {
      document.getElementById('summaryList').innerHTML = '';
      list.innerHTML = '<div class="empty-state"><strong>今天还没有记录</strong><p>完成左侧第一条工作记录后，时间轴会在这里出现。</p></div>';
      return d.records;
    }
    // Populate summary datalist with today's unique summaries
    document.getElementById('summaryList').innerHTML = [...new Set(d.records.map(r => r.summary).filter(Boolean))].map(s => '<option value="' + escapeHtml(s) + '">').join('');
    const records = d.records.slice().sort(function(a, b) {
      const sa = (a.startTime || '') + (a.endTime || '');
      const sb = (b.startTime || '') + (b.endTime || '');
      return sa.localeCompare(sb);
    });
    list.classList.add('timeline-list');
    list.innerHTML = layoutTimeline(records).map(buildTimelineItem).join('');
    return d.records;
  } catch(e) {
    if (seq !== entryLoadSeq || date !== entryDate) return null;
    list.innerHTML = '<div class="empty-state is-error"><strong>记录加载失败</strong><p>' + escapeHtml(errorMessage(e, '请检查本地服务后重试')) + '</p><button class="btn btn-secondary" type="button" onclick="loadEntryRecords()">重新加载</button></div>';
    return null;
  } finally {
    if (seq === entryLoadSeq) list.setAttribute('aria-busy', 'false');
  }
}

function readEntryForm() {
  const task = selectedTask();
  return {
    date: entryInput.value,
    startTime: document.getElementById('inputStart').value,
    endTime: document.getElementById('inputEnd').value,
    project: document.getElementById('inputProject').value.trim(),
    category: document.getElementById('inputCategory').value.trim(),
    content: document.getElementById('inputContent').value.trim(),
    status: document.getElementById('inputStatus').value,
    note: document.getElementById('inputNote').value.trim(),
    summary: document.getElementById('inputSummary').value.trim(),
    taskId: task ? task.id : '',
    taskTitle: task ? task.title : '',
    taskProgress: task ? getProgressSliderValue('inputTaskProgress') : 0
  };
}

function validateEntryForm(record) {
  const required = [
    ['inputProject', record.project, '请填写工作项目'],
    ['inputCategory', record.category, '请填写工作分类'],
    ['inputSummary', record.summary, '请填写相关模块'],
    ['inputContent', record.content, '请填写工作内容']
  ];
  required.forEach(function(item) { markFieldInvalid(item[0], false); });
  markFieldInvalid('inputEnd', false);
  for (const item of required) {
    if (!item[1]) {
      markFieldInvalid(item[0], true);
      setFeedback('entryFormStatus', item[2], 'error');
      document.getElementById(item[0]).focus();
      return false;
    }
  }
  if (calcHours(record.startTime, record.endTime) <= 0) {
    markFieldInvalid('inputEnd', true);
    setFeedback('entryFormStatus', '结束时间需要晚于开始时间', 'error');
    document.getElementById('inputEnd').focus();
    return false;
  }
  setFeedback('entryFormStatus', '', '');
  return true;
}

document.getElementById('btnAddRecord').addEventListener('click', async function() {
  if (entrySaving || eid) return;
  const record = readEntryForm();
  if (!validateEntryForm(record)) return;
  const button = document.getElementById('btnAddRecord');
  setButtonBusy(button, true, '正在添加...');
  setEntrySaving(true);

  try {
    await api('/api/records', { method:'POST', body: JSON.stringify(record) });
    await finishEntrySave(record, '记录已添加');
  } catch(e) {
    setFeedback('entryFormStatus', '添加失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
    setEntrySaving(false);
  }
});

async function deleteRecord(id) {
  if (!confirm('确认删除这条工作记录？')) return;
  try {
    await api('/api/records', { method:'DELETE', body: JSON.stringify({ id, date: entryDate }) });
    if (eid === id) cancelEdit();
    await loadEntryRecords();
    notify('记录已删除', 'success');
  } catch(e) {
    notify('删除失败：' + errorMessage(e, '请稍后重试'), 'error');
  }
}

document.addEventListener('keydown', e => {
  if ((e.ctrlKey||e.metaKey) && e.key === 'Enter') document.getElementById('btnAddRecord').click();
});

['inputProject','inputCategory','inputSummary','inputContent','inputEnd'].forEach(function(id) {
  document.getElementById(id).addEventListener('input', function() {
    markFieldInvalid(id, false);
    if (document.getElementById('entryFormStatus').classList.contains('is-error')) setFeedback('entryFormStatus', '', '');
  });
});

// ===== 日报统计 =====
let dailyDate = todayStr();
const dailyInput = document.getElementById('dailyDate');
let dailyRenderSeq = 0;
dailyInput.value = dailyDate;

document.getElementById('dailyPrevDay').addEventListener('click', () => {
  const d = new Date(dailyInput.value); d.setDate(d.getDate() - 1);
  dailyInput.value = formatDate(d); dailyDate = dailyInput.value;
  renderDailySummary('left');
});
document.getElementById('dailyNextDay').addEventListener('click', () => {
  const d = new Date(dailyInput.value); d.setDate(d.getDate() + 1);
  dailyInput.value = formatDate(d); dailyDate = dailyInput.value;
  renderDailySummary('right');
});
document.getElementById('dailyToday').addEventListener('click', () => {
  dailyInput.value = todayStr(); dailyDate = dailyInput.value;
  renderDailySummary();
});
dailyInput.addEventListener('change', () => { dailyDate = dailyInput.value; renderDailySummary(); });

async function renderDailySummary(slideDir) {
  const seq = ++dailyRenderSeq;
  const c = document.getElementById('dailySummary');
  c.setAttribute('aria-busy', 'true');
  try {
    const d = await api('/api/daily-summary?date=' + dailyDate);
    if (seq !== dailyRenderSeq) return;
    if (!d.summary || d.summary.length === 0) {
      c.innerHTML = '<div class="empty-state"><strong>该日期暂无工作记录</strong><p>切换日期，或先在日报填写页添加记录。</p></div>';
      return;
    }
    const dateLabel = new Date(dailyDate).toLocaleDateString('zh-CN', { year:'numeric', month:'long', day:'numeric', weekday:'long' });
    const total = d.grandTotal;
    const count = d.summary.length;
    const itemCount = d.summary.reduce((sum, s) => sum + ((s.items && s.items.length) || 0), 0);
    let html = '<div class="daily-stats-container">' +
      '<div class="daily-stats-heading">' +
        '<div class="daily-stats-title">日报统计</div>' +
        '<div class="daily-stats-date">' + escapeHtml(dateLabel) + '</div>' +
      '</div>' +
      '<div class="daily-stats-bar">' +
        '<div class="stat-block"><span class="stat-label">总用时</span><span class="stat-value">' + total + '</span><span class="stat-unit">h</span></div>' +
        '<div class="stat-divider"></div>' +
        '<div class="stat-block"><span class="stat-label">工作分类</span><span class="stat-value">' + count + '</span><span class="stat-unit">项</span></div>' +
        '<div class="stat-divider"></div>' +
        '<div class="stat-block"><span class="stat-label">工作条目</span><span class="stat-value">' + itemCount + '</span><span class="stat-unit">条</span></div>' +
      '</div>';

    function parseItem(item) {
      if (typeof item === 'object') return item;
      var m = item.match(/^(\d{2}:\d{2}-\d{2}:\d{2}) /);
      var ts = m ? m[1] : '';
      var rest = m ? item.substring(m[0].length) : item;
      var pm = rest.match(/^\[([^\]]+)\] /);
      return { timeStr: ts, project: pm ? pm[1] : '', summary: '', status: '', content: pm ? rest.substring(pm[0].length) : rest, hours: 0 };
    }

    function itemHours(obj) {
      if (obj.hours || obj.hours === 0) return Math.round(Number(obj.hours || 0) * 100) / 100;
      if (!obj.timeStr) return 0;
      var parts = obj.timeStr.split('-');
      return parts.length === 2 ? calcHours(parts[0], parts[1]) : 0;
    }

    function contentLines(content) {
      return String(content || '').split(/\r?\n/).map(function(line) {
        return line.trim();
      }).filter(Boolean);
    }

    d.summary.forEach((s) => {
      const items = s.items || [];
      html += '<section class="daily-category">' +
        '<div class="daily-category-header">' +
          '<div class="daily-category-meta">' +
            '<span class="daily-category-title">' + escapeHtml(s.category) + '</span>' +
            '<span class="daily-category-count">' + items.length + ' 条工作内容</span>' +
          '</div>' +
          '<div class="daily-category-hours">' + s.totalHours + ' h</div>' +
        '</div>' +
        '<div class="daily-work-list">';
      html += items.map(function(item) {
        var obj = parseItem(item);
        var lines = contentLines(obj.content);
        var contentHtml = lines.length ? lines.map(function(line) {
          return '<div class="daily-work-content-line">' + escapeHtml(line) + '</div>';
        }).join('') : '<div class="daily-work-content-line">（无工作内容）</div>';
        var taskHtml = obj.taskTitle ? '<div class="daily-work-content-line">关联任务：' + escapeHtml(obj.taskTitle) + '（完成度 ' + (obj.taskProgress || 0) + '%）</div>' : '';
        var statusClass = obj.status === '已完成' ? ' is-done' : (obj.status ? ' is-active' : '');
        return '<article class="daily-work-item">' +
          '<div class="daily-work-time">' +
            '<div class="daily-work-range">' + escapeHtml(obj.timeStr || '未填时间') + '</div>' +
            '<div class="daily-work-hours">' + itemHours(obj) + 'h</div>' +
          '</div>' +
          '<div class="daily-work-main">' +
            '<div class="daily-work-top">' +
              '<span class="daily-work-module">' + escapeHtml(obj.summary || obj.project || s.category) + '</span>' +
              (obj.project ? '<span class="daily-work-pill">' + escapeHtml(obj.project) + '</span>' : '') +
              (obj.status ? '<span class="daily-work-status' + statusClass + '">' + escapeHtml(obj.status) + '</span>' : '') +
            '</div>' +
            '<div class="daily-work-content">' + taskHtml + contentHtml + '</div>' +
          '</div>' +
        '</article>';
      }).join('');
      html += '</div></section>';
    });
    html += '</div>';

    c.innerHTML = html;
    if (slideDir) {
      c.classList.remove('stats-refresh');
      requestAnimationFrame(function() { c.classList.add('stats-refresh'); });
    }
  } catch(e) {
    if (seq !== dailyRenderSeq) return;
    c.innerHTML = '<div class="empty-state is-error"><strong>日报统计加载失败</strong><p>' + escapeHtml(errorMessage(e, '请稍后重试')) + '</p><button class="btn btn-secondary" type="button" onclick="renderDailySummary()">重新加载</button></div>';
  } finally {
    if (seq === dailyRenderSeq) c.setAttribute('aria-busy', 'false');
  }
}

// ===== 周报统计 =====
let weeklyMonday = getWeekMonday(new Date());
weeklyMonday.setDate(weeklyMonday.getDate() - 7);
let weeklyRenderSeq = 0;

document.getElementById('weeklyThisWeek').addEventListener('click', () => {
  weeklyMonday = getWeekMonday(new Date());
  renderWeeklySummary();
});
document.getElementById('weeklyLastWeek').addEventListener('click', () => {
  weeklyMonday = getWeekMonday(new Date());
  weeklyMonday.setDate(weeklyMonday.getDate() - 7);
  renderWeeklySummary();
});
document.getElementById('weeklyPrev').addEventListener('click', () => {
  weeklyMonday.setDate(weeklyMonday.getDate() - 7);
  renderWeeklySummary();
});
document.getElementById('weeklyNext').addEventListener('click', () => {
  weeklyMonday.setDate(weeklyMonday.getDate() + 7);
  renderWeeklySummary();
});

async function renderWeeklySummary(slideDir) {
  const seq = ++weeklyRenderSeq;
  const start = formatDate(weeklyMonday);
  const end = formatDate(getWeekEnd(weeklyMonday));
  document.getElementById('weekLabel').textContent = weekLabel(weeklyMonday);
  const c = document.getElementById('weeklySummary');
  c.setAttribute('aria-busy', 'true');

  try {
    const d = await api('/api/weekly-summary?start=' + start + '&end=' + end);
    if (seq !== weeklyRenderSeq) return;
    if (!d.report || d.report.length === 0) {
      c.innerHTML = '<div class="empty-state"><strong>该周暂无工作记录</strong><p>切换周次查看其他时间范围。</p></div>';
      return;
    }
    let html = '<div class="summary-bar">' +
      '<div class="summary-item"><div class="value">' + d.grandTotal + '</div><div class="label">周总用时(h)</div></div>' +
      '<div class="summary-item"><div class="value">' + d.report.length + '</div><div class="label">工作分类数</div></div>' +
      '</div>';
    html += '<div class="table-scroll"><table class="stats-table"><thead><tr><th>工作分类</th>';
    d.dayLabels.forEach(l => { html += '<th class="num">' + l + '</th>'; });
    html += '<th class="num">总计(h)</th><th>进展</th></tr></thead><tbody>';
    d.report.forEach((r) => {
      html += '<tr><td><strong>' + escapeHtml(r.category) + '</strong></td>';
      r.dayHours.forEach(h => { html += '<td class="num">' + (h > 0 ? h : '-') + '</td>'; });
      html += '<td class="num" style="font-weight:700;color:var(--accent)">' + r.totalHours + '</td>';
      html += '<td>' + r.statuses.map(st => '<span class="record-status ' + statusClass(st) + '">' + escapeHtml(st) + '</span> ').join('') + '</td></tr>';
    });
    html += '<tr class="total-row"><td><strong>日总计</strong></td>';
    d.dailyTotals.forEach(t => { html += '<td class="num"><strong>' + t + '</strong></td>'; });
    html += '<td class="num"><strong>' + d.grandTotal + '</strong></td><td></td></tr>';
    html += '</tbody></table></div>';

    c.innerHTML = html;
    if (slideDir) {
      c.classList.remove('stats-refresh');
      requestAnimationFrame(function() { c.classList.add('stats-refresh'); });
    }
  } catch(e) {
    if (seq !== weeklyRenderSeq) return;
    c.innerHTML = '<div class="empty-state is-error"><strong>周报统计加载失败</strong><p>' + escapeHtml(errorMessage(e, '请稍后重试')) + '</p><button class="btn btn-secondary" type="button" onclick="renderWeeklySummary()">重新加载</button></div>';
  } finally {
    if (seq === weeklyRenderSeq) c.setAttribute('aria-busy', 'false');
  }
}

// ===== 初始化周=====
Promise.all([loadEntryRecords(), loadProjects(), loadCategories(), loadTasks()]);
initProgressSlider('inputTaskProgress');
initProgressSlider('taskProgress');

document.getElementById('btnSaveTask').addEventListener('click', async function() {
  var title = document.getElementById('taskTitle').value.trim();
  markFieldInvalid('taskTitle', !title);
  if (!title) {
    setFeedback('taskFormStatus', '请填写任务标题', 'error');
    document.getElementById('taskTitle').focus();
    return;
  }
  var body = {
    id: editingTaskId,
    title: title,
    project: document.getElementById('taskProject').value.trim(),
    category: document.getElementById('taskCategory').value.trim(),
    description: document.getElementById('taskDescription').value.trim(),
    priority: document.getElementById('taskPriority').value,
    progress: getProgressSliderValue('taskProgress')
  };
  var button = document.getElementById('btnSaveTask');
  var wasEditing = !!editingTaskId;
  setButtonBusy(button, true, wasEditing ? '正在保存...' : '正在创建...');
  try {
    await api('/api/tasks', { method: editingTaskId ? 'PUT' : 'POST', body: JSON.stringify(body) });
    cancelTaskEdit();
    await loadTasks(true);
    setFeedback('taskFormStatus', wasEditing ? '任务已更新' : '任务已创建', 'success');
    notify(wasEditing ? '任务已更新' : '任务已创建', 'success');
  } catch(e) {
    setFeedback('taskFormStatus', '保存失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
  }
});

document.getElementById('btnCancelTaskEdit').addEventListener('click', cancelTaskEdit);

function cancelTaskEdit() {
  editingTaskId = null;
  document.getElementById('taskFormTitle').textContent = '新增任务';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskProject').value = '';
  document.getElementById('taskCategory').value = '';
  document.getElementById('taskDescription').value = '';
  document.getElementById('taskPriority').value = 'normal';
  setProgressSlider(document.getElementById('taskProgress'), 0, true);
  document.getElementById('btnCancelTaskEdit').style.display = 'none';
  markFieldInvalid('taskTitle', false);
  var card = document.getElementById('taskFormTitle').closest('.card');
  if (card) card.classList.remove('is-editing');
  if (document.getElementById('taskFormStatus').classList.contains('is-error')) setFeedback('taskFormStatus', '', '');
}

function editTask(id) {
  var task = tasks.find(function(t) { return t.id === id; });
  if (!task) return;
  editingTaskId = id;
  document.getElementById('taskFormTitle').textContent = '修改任务';
  document.getElementById('taskTitle').value = task.title || '';
  document.getElementById('taskProject').value = task.project || '';
  document.getElementById('taskCategory').value = task.category || '';
  document.getElementById('taskDescription').value = task.description || '';
  document.getElementById('taskPriority').value = task.priority || 'normal';
  setProgressSlider(document.getElementById('taskProgress'), task.progress || 0, true);
  document.getElementById('btnCancelTaskEdit').style.display = '';
  var card = document.getElementById('taskFormTitle').closest('.card');
  if (card) card.classList.add('is-editing');
  setFeedback('taskFormStatus', '正在修改现有任务', 'info');
  document.getElementById('taskFormTitle').scrollIntoView({ behavior:'smooth' });
}

async function deleteTask(id) {
  if (!confirm('确认删除该任务？')) return;
  try {
    await api('/api/tasks', { method:'DELETE', body: JSON.stringify({ id: id }) });
    await loadTasks(true);
    notify('任务已删除', 'success');
  } catch(e) {
    notify('任务删除失败：' + errorMessage(e, '请稍后重试'), 'error');
  }
}

// Edit mode
var eid=null;
editRecord=function(id){populateEdit(id);};

function setEntryEditingState(active) {
var editor=document.querySelector('#view-entry .entry-editor-card');
if(editor)editor.classList.toggle('is-editing',active);
}

function populateEdit(id){
if(entrySaving)return;
var el=document.querySelector('.record-item[data-id='+String.fromCharCode(34)+id+String.fromCharCode(34)+']');
if(!el)return;
var rec=currentEntryRecords.find(function(r){return String(r.id)===String(id);});
if(!rec){notify('未找到这条记录，请刷新后重试','error');return;}
document.getElementById('inputStart').value=rec.startTime||'';
document.getElementById('inputEnd').value=rec.endTime||'';
document.getElementById('inputProject').value=rec.project||'';
document.getElementById('inputCategory').value=rec.category||'';
document.getElementById('inputContent').value=rec.content||'';
document.getElementById('inputSummary').value=rec.summary||'';
document.getElementById('inputStatus').value=rec.status||'已完成';
document.getElementById('inputNote').value=rec.note||'';
if(rec.taskId){
var sel=document.getElementById('inputTask');
if(!tasks.some(function(t){return t.id===rec.taskId;})){
sel.innerHTML += '<option value="'+escapeHtml(rec.taskId)+'">'+escapeHtml(rec.taskTitle||'历史任务')+'</option>';
}
sel.value=rec.taskId;
}
setProgressSlider(document.getElementById('inputTaskProgress'), rec.taskProgress||0, true);
updateHoursDisplay();eid=id;
document.getElementById('inputTemplate').value='';
document.getElementById('inputTemplate').disabled=true;
document.getElementById('btnAddRecord').disabled=true;
document.getElementById('btnModifyRecord').style.display='';
document.getElementById('btnCancelEdit').style.display='';
setEntryEditingState(true);
setFeedback('entryFormStatus','正在修改现有记录','info');
document.querySelector('#view-entry .entry-surface-header').scrollIntoView({behavior:'smooth'});
}
function cancelEdit(){
eid=null;
document.getElementById('inputContent').value='';
document.getElementById('inputProject').value='';
document.getElementById('inputCategory').value='';
document.getElementById('inputSummary').value='';
document.getElementById('inputNote').value='';
document.getElementById('inputTask').value='';
setProgressSlider(document.getElementById('inputTaskProgress'), 0, true);
document.getElementById('btnAddRecord').disabled=entrySaving;
document.getElementById('inputTemplate').value='';
document.getElementById('inputTemplate').disabled=entrySaving;
document.getElementById('btnModifyRecord').style.display='none';
document.getElementById('btnCancelEdit').style.display='none';
setEntryEditingState(false);
['inputProject','inputCategory','inputSummary','inputContent','inputEnd'].forEach(function(id){markFieldInvalid(id,false);});
if(document.getElementById('entryFormStatus').classList.contains('is-error')||document.getElementById('entryFormStatus').classList.contains('is-info'))setFeedback('entryFormStatus','','');
}

async function updateRecord(){
if(!eid||entrySaving)return;
var record=readEntryForm();
record.id=eid;
if(!validateEntryForm(record))return;
var button=document.getElementById('btnModifyRecord');
setButtonBusy(button,true,'正在保存...');
setEntrySaving(true);
try{
await api('/api/records',{method:'PUT',body:JSON.stringify(record)});
await finishEntrySave(record,'记录已更新');
}catch(e){
setFeedback('entryFormStatus','保存失败：'+errorMessage(e,'请稍后重试'),'error');
}finally{
setButtonBusy(button,false);
setEntrySaving(false);
}
}

document.getElementById('btnModifyRecord').addEventListener('click',updateRecord);
document.getElementById('btnCancelEdit').addEventListener('click',cancelEdit);

// Text report
var textMonday=getWeekMonday(new Date());textMonday.setDate(textMonday.getDate()-7);
document.getElementById('textThisWeek').addEventListener('click',function(){textMonday=getWeekMonday(new Date());renderTextReport();});
document.getElementById('textLastWeek').addEventListener('click',function(){textMonday=getWeekMonday(new Date());textMonday.setDate(textMonday.getDate()-7);renderTextReport();});
document.getElementById('textPrev').addEventListener('click',function(){textMonday.setDate(textMonday.getDate()-7);renderTextReport();});
document.getElementById('textNext').addEventListener('click',function(){textMonday.setDate(textMonday.getDate()+7);renderTextReport();});
async function renderTextReport(){
var start=formatDate(textMonday);var end=formatDate(getWeekEnd(textMonday));
document.getElementById('textLabel').textContent=weekLabel(textMonday);
var content=document.getElementById('textContent');content.setAttribute('aria-busy','true');
try{var d=await api('/api/weekly-text?start='+start+'&end='+end);content.value=d.text||'该周暂无记录';}catch(e){content.value='文字周报加载失败：'+errorMessage(e,'请稍后重试');}finally{content.setAttribute('aria-busy','false');}
}
document.getElementById('btnCopyText').addEventListener('click',async function(){var ta=document.getElementById('textContent');try{await navigator.clipboard.writeText(ta.value);notify('文字周报已复制','success');}catch(e){ta.removeAttribute('readonly');ta.select();ta.setSelectionRange(0,99999);document.execCommand('copy');ta.setAttribute('readonly','');notify('文字周报已复制','success');}});

document.getElementById('taskTitle').addEventListener('input',function(){markFieldInvalid('taskTitle',false);if(document.getElementById('taskFormStatus').classList.contains('is-error'))setFeedback('taskFormStatus','','');});

 // ===== splash overlay =====
 document.getElementById('splashConfirm').addEventListener('click', function() {
   var overlay = document.getElementById("splashOverlay");
   overlay.classList.add('hidden');
   setTimeout(function() {
     overlay.style.display = 'none';
   }, 200);
 });
