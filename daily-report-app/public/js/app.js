// ============================================
// 日报与周报管理工具 v1.5
// 前端交互逻辑
// ============================================
// ===== 工具函数 =====
function formatDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function todayStr() { return formatDate(new Date()); }
function escapeHtml(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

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
    const m = { '已完成':'status-completed','开展中':'status-progress','部分完成':'status-partial','未完成':'status-incomplete','已暂停':'status-paused','已取消':'status-cancelled','已取消':'status-cancelled' };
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

function timeRangeLabel(r) {
  if (r.startTime && r.endTime) return r.startTime + ' - ' + r.endTime;
  return r.startTime || r.endTime || '';
}

function timeToMinutes(value) {
  const parts = String(value || '').split(':').map(Number);
  return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) ? parts[0] * 60 + parts[1] : null;
}

function layoutTimeline(records) {
  const items = records.map(function(r, idx) {
    const start = timeToMinutes(r.startTime);
    const end = timeToMinutes(r.endTime);
    return { r: r, idx: idx, start: start, end: end, duration: start !== null && end !== null && end > start ? end - start : 0 };
  });
  const timed = items.filter(function(item) { return item.duration > 0; });
  const axisStart = timed.length ? Math.min.apply(null, timed.map(function(item) { return item.start; })) : 0;
  const axisEnd = timed.length ? Math.max.apply(null, timed.map(function(item) { return item.end; })) : 1;
  const total = Math.max(axisEnd - axisStart, 1);
  return items.map(function(item) {
    const start = item.duration > 0 ? item.start : axisStart;
    return {
      r: item.r,
      idx: item.idx,
      top: (start - axisStart) / total * 100,
      height: item.duration > 0 ? item.duration / total * 100 : 0
    };
  });
}

function buildTimelineItem(item) {
  const r = item.r;
  const idx = item.idx;
  const accent = timelineAccent(r.startTime, idx);
  const timeStr = timeRangeLabel(r);
  const project = r.project ? '<span class="record-project">' + escapeHtml(r.project) + '</span>' : '';
  const category = r.category ? '<span class="record-category">' + escapeHtml(r.category) + '</span>' : '';
  const status = r.status ? '<span class="record-status ' + statusClass(r.status) + '">' + escapeHtml(r.status) + '</span>' : '';
  const summary = escapeHtml(r.summary || r.project || r.category || '未填写');
  const note = r.note ? '<div class="timeline-note">备注：' + escapeHtml(r.note) + '</div>' : '';
  const bubbleDirection = item.top + item.height / 2 > 55 ? ' timeline-bubble-up' : '';
  return '<div class="record-item timeline-item' + bubbleDirection + '" data-id="' + r.id + '" style="--timeline-accent:' + accent + ';--timeline-top:' + item.top + '%;--timeline-height:' + item.height + '%">' +
    '<div class="timeline-gutter">' +
      '<div class="record-time timeline-time"><span>' + escapeHtml(r.startTime || '') + '</span><span class="timeline-time-end">' + escapeHtml(r.endTime || '') + '</span></div>' +
      '<span class="timeline-dot"></span>' +
      '<span class="timeline-segment"></span>' +
    '</div>' +
    '<div class="record-body timeline-body">' +
      '<div class="record-title">' + project + category + '</div>' +
      '<div class="record-content">' + escapeHtml(r.content) + '</div>' +
      '<div class="record-meta">' +
        '<span class="record-hours">' + r.hours + 'h</span>' + status +
      '</div>' +
      note +
      '<div class="timeline-bubble">' +
        '<div class="timeline-bubble-time">' + escapeHtml(timeStr) + (r.hours ? ' · ' + r.hours + ' h' : '') + '</div>' +
        '<div class="timeline-bubble-line"><span class="timeline-bubble-label">相关模块</span><span>' + summary + '</span></div>' +
        '<div class="timeline-bubble-line"><span class="timeline-bubble-label">工作进度</span><span>' + (r.status ? escapeHtml(r.status) : '未填写') + '</span></div>' +
        '<div class="timeline-bubble-line"><span class="timeline-bubble-label">工作内容</span><span>' + escapeHtml(r.content) + '</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="record-actions">' +
      '<button class="btn-icon" onclick="editRecord(\'' + r.id + '\')" title="编辑">&#9998;</button>' +
      '<button class="btn-icon danger" onclick="deleteRecord(\'' + r.id + '\')" title="删除">&#10005;</button>' +
    '</div>' +
  '</div>';
}

// ===== API =====
async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  return res.json();
}
var tasks = [];
var editingTaskId = null;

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

async function loadTasks() {
  try {
    var d = await api('/api/tasks');
    tasks = d.tasks || [];
    renderTaskOptions();
    renderTasks();
  } catch(e) { console.log(e); }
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
    ['总任务数', total],
    ['未完成', pending],
    ['已完成', done],
    ['重要任务', important],
    ['紧急任务', urgent]
  ].map(function(item) {
    return '<div class="task-stat"><div class="task-stat-value">' + item[1] + '</div><div class="task-stat-label">' + item[0] + '</div></div>';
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
          '<span>' + priorityText(t.priority) + '</span>' +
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
 // ===== Tab 切换（1秒滑入滑出） =====
var tabOrder = ['entry','daily','weekly','text','tasks','settings'];
var tabSwitching = false;
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    if (tabSwitching) return;
    var tabName = btn.dataset.tab;
    var newView = document.getElementById('view-' + tabName);
    if (!newView || newView.classList.contains('active')) return;

    var oldView = document.querySelector('.tab-content.active');
    tabSwitching = true;

    // 计算滑出方向（向前还是向后）
var oldIdx = -1;
    if (oldView) {
      var oldTab = oldView.id.replace('view-', '');
      oldIdx = tabOrder.indexOf(oldTab);
    }
    var newIdx = tabOrder.indexOf(tabName);
    var forward = newIdx > oldIdx;

    // 1)
document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');

    // 2) 
if (oldView) {
      oldView.classList.remove('tab-slide-in-right', 'tab-slide-in-left');
      if (forward) {
        oldView.classList.add('tab-slide-out-left');
      } else {
        oldView.classList.add('tab-slide-out-right');
      }

      //
if (oldView.id === 'view-entry') {
        var tc = document.getElementById('todayRecordCard');
        if (tc) tc.style.display = 'none';
      }
    }

    //
setTimeout(function() {
      if (oldView) {
        oldView.style.display = 'none';
        oldView.classList.remove('active', 'tab-slide-out-left', 'tab-slide-out-right');
      }

      newView.style.display = 'block';
      newView.classList.add('active');
      if (forward) {
        newView.classList.add('tab-slide-in-right');
      } else {
        newView.classList.add('tab-slide-in-left');
      }

      // 4) 
if (tabName === 'daily') renderDailySummary();
      else if (tabName === 'weekly') renderWeeklySummary();
      else if (tabName === 'text') renderTextReport();
      else if (tabName === 'tasks') loadTasks();
      else if (tabName === 'entry') { loadEntryRecords(); loadProjects(); loadCategories(); loadTasks();
        var tc = document.getElementById('todayRecordCard');
        if (tc) tc.style.display = ''; }

      // 5) 1 秒后清除滑入 class
setTimeout(function() {
        newView.classList.remove('tab-slide-in-right', 'tab-slide-in-left');
        tabSwitching = false;
      }, 1000);
    }, 1000);
  });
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
  if (!project) return;
  try {
    const d = await api('/api/projects', { method:'POST', body: JSON.stringify({ project }) });
    if (d.success) {
      await loadProjects();
      inp.value = project;
    }
  } catch(e) { console.log(e); }
});

document.getElementById('btnAddCategory').addEventListener('click', async () => {
  const inp = document.getElementById('inputCategory');
  const cat = inp.value.trim();
  if (!cat) return;
  try {
    const d = await api('/api/categories', { method:'POST', body: JSON.stringify({ category: cat }) });
    if (d.success) {
      await loadCategories();
      // 重新设置输入
inp.value = cat;
    }
  } catch(e) { console.log(e); }
});

// ===== 时间自动计算 =====
function updateHoursDisplay() {
  const start = document.getElementById('inputStart').value;
  const end = document.getElementById('inputEnd').value;
  const h = calcHours(start, end);
  document.getElementById('inputHoursDisplay').textContent = h + ' h';
}
document.getElementById('inputStart').addEventListener('change', updateHoursDisplay);
document.getElementById('inputEnd').addEventListener('change', updateHoursDisplay);
document.getElementById('inputTask').addEventListener('change', function() {
  var task = selectedTask();
  setProgressSlider(document.getElementById('inputTaskProgress'), task ? task.progress : 0, true);
});

// ===== 日报填写 =====
let entryDate = todayStr();
const entryInput = document.getElementById('entryDate');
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

async function loadEntryRecords() {
  try {
    const d = await api('/api/records?date=' + entryDate);
    const list = document.getElementById('entryRecordList');
    document.getElementById('entryCount').textContent = d.records.length + ' 条记录';
    if (d.records.length === 0) {
      document.getElementById('summaryList').innerHTML = '';
      list.innerHTML = '<div class="empty-state"><div class="icon">📋</div><p>暂无记录，在上方添加吧</p></div>';
      return;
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
  } catch(e) { console.log(e); }
}

document.getElementById('btnAddRecord').addEventListener('click', async () => {
  const start = document.getElementById('inputStart').value;
  const end = document.getElementById('inputEnd').value;
  const project = document.getElementById('inputProject').value.trim();
  const category = document.getElementById('inputCategory').value.trim();
  const content = document.getElementById('inputContent').value.trim();
  const status = document.getElementById('inputStatus').value;
  const note = document.getElementById('inputNote').value.trim();
  const summary = document.getElementById('inputSummary').value.trim();
  const task = selectedTask();
  const taskProgress = task ? getProgressSliderValue('inputTaskProgress') : 0;

  if (!project) { alert('Please enter project'); return; }
  if (!category) { alert('Please enter category'); return; }
  if (!content) { alert('Please enter content'); return; }
  if (calcHours(start, end) <= 0) { alert('Please check time'); return; }
  if (!summary) { alert('请输入相关模块'); return; }

  try {
    await api('/api/records', { method:'POST', body: JSON.stringify({
      date: entryInput.value, startTime: start, endTime: end,
      project, category, content, status, note, summary,
      taskId: task ? task.id : '',
      taskTitle: task ? task.title : '',
      taskProgress
    })});
    document.getElementById('inputContent').value = '';
    document.getElementById('inputSummary').value = '';
    document.getElementById('inputNote').value = '';
    document.getElementById('inputTask').value = '';
    setProgressSlider(document.getElementById('inputTaskProgress'), 0, true);
    await loadEntryRecords();
    await loadProjects();
    await loadCategories();
    await loadTasks();
  } catch(e) { alert('Add failed'); }
});

async function deleteRecord(id) {
  if (!confirm('Confirm delete?')) return;
  try {
    await api('/api/records', { method:'DELETE', body: JSON.stringify({ id, date: entryDate }) });
    await loadEntryRecords();
  } catch(e) { alert('Delete failed'); }
}

function editRecord(id) {
  const el = document.querySelector('.record-item[data-id="' + id + '"]');
  if (!el) return;
  const timeTxt = el.querySelector('.record-time').textContent;
  const parts = timeTxt.split(' - ');
  if (parts.length === 2) {
    document.getElementById('inputStart').value = parts[0].trim();
    document.getElementById('inputEnd').value = parts[1].trim();
  }
  const projectEl = el.querySelector('.record-project');
  const categoryEl = el.querySelector('.record-category');
  document.getElementById('inputProject').value = projectEl ? projectEl.textContent : '';
  document.getElementById('inputCategory').value = categoryEl ? categoryEl.textContent : '';
  document.getElementById('inputContent').value = el.querySelector('.record-content').textContent;
  const hEl = el.querySelector('.record-hours');
  if (hEl) {
    const h = parseFloat(hEl.textContent);
    if (!isNaN(h)) { /* keep time for reference */ }
  }
  updateHoursDisplay();
  deleteRecord(id);
  document.querySelector('.card-header .card-title').scrollIntoView({ behavior:'smooth' });
}

document.addEventListener('keydown', e => {
  if ((e.ctrlKey||e.metaKey) && e.key === 'Enter') document.getElementById('btnAddRecord').click();
});

// ===== 日报统计 =====
let dailyDate = todayStr();
const dailyInput = document.getElementById('dailyDate');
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
  try {
    const d = await api('/api/daily-summary?date=' + dailyDate);
    const c = document.getElementById('dailySummary');
    if (!d.summary || d.summary.length === 0) {
      c.innerHTML = '<div class="empty-state" style="animation:fadeInUp 0.4s ease"><div class="icon">??</div><p>该日期暂无工作记录/p></div>';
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

    d.summary.forEach((s, i) => {
      const items = s.items || [];
      html += '<section class="daily-category" style="animation-delay:' + (i * 0.04) + 's">' +
        '<div class="daily-category-header">' +
          '<div class="daily-category-meta">' +
            '<span class="daily-category-title">' + escapeHtml(s.category) + '</span>' +
            '<span class="daily-category-count">' + items.length + ' 条工作内容</span>' +
          '</div>' +
          '<div class="daily-category-hours">' + s.totalHours + ' h</div>' +
        '</div>' +
        '<div class="daily-work-list">';
      html += items.map(function(item, idx) {
        var obj = parseItem(item);
        var lines = contentLines(obj.content);
        var contentHtml = lines.length ? lines.map(function(line) {
          return '<div class="daily-work-content-line">' + escapeHtml(line) + '</div>';
        }).join('') : '<div class="daily-work-content-line">（无工作内容）</div>';
        var taskHtml = obj.taskTitle ? '<div class="daily-work-content-line">关联任务：' + escapeHtml(obj.taskTitle) + '（完成度 ' + (obj.taskProgress || 0) + '%）</div>' : '';
        var statusClass = obj.status === '已完成' ? ' is-done' : (obj.status ? ' is-active' : '');
        return '<article class="daily-work-item" style="animation-delay:' + ((i * 0.04) + (idx * 0.03)) + 's">' +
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

    if (slideDir) {
      const exitClass = slideDir === 'left' ? 'slide-exit-left' : 'slide-exit-right';
      const enterClass = slideDir === 'left' ? 'slide-enter-right' : 'slide-enter-left';
      c.style.animation = 'none';
      c.classList.add(exitClass);
      setTimeout(() => {
        c.classList.remove(exitClass);
        c.innerHTML = html;
        c.classList.add(enterClass);
        setTimeout(() => c.classList.remove(enterClass), 350);
      }, 200);
    } else {
      c.innerHTML = html;
    }
  } catch(e) { console.log(e); }
}

// ===== 周报统计 =====
let weeklyMonday = getWeekMonday(new Date());
weeklyMonday.setDate(weeklyMonday.getDate() - 7);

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
  const start = formatDate(weeklyMonday);
  const end = formatDate(getWeekEnd(weeklyMonday));
  document.getElementById('weekLabel').textContent = weekLabel(weeklyMonday);

  try {
    const d = await api('/api/weekly-summary?start=' + start + '&end=' + end);
    const c = document.getElementById('weeklySummary');
    if (!d.report || d.report.length === 0) {
      c.innerHTML = '<div class="empty-state" style="animation:fadeInUp 0.4s ease"><div class="icon">??</div><p>该周暂无工作记录</p></div>';
      return;
    }
    let html = '<div class="summary-bar">' +
      '<div class="summary-item"><div class="value">' + d.grandTotal + '</div><div class="label">周总用时(h)</div></div>' +
      '<div class="summary-item"><div class="value">' + d.report.length + '</div><div class="label">工作分类数</div></div>' +
      '</div>';
    html += '<div style="overflow-x:auto"><table class="stats-table"><thead><tr><th>工作分类</th>';
    d.dayLabels.forEach(l => { html += '<th class="num">' + l + '</th>'; });
    html += '<th class="num">总计(h)</th><th>进展</th></tr></thead><tbody>';
    d.report.forEach((r, i) => {
      html += '<tr style="animation:fadeInUp 0.3s ease both;animation-delay:' + (i * 0.04) + 's"><td><strong>' + escapeHtml(r.category) + '</strong></td>';
      r.dayHours.forEach(h => { html += '<td class="num">' + (h > 0 ? h : '-') + '</td>'; });
      html += '<td class="num" style="font-weight:700;color:var(--accent)">' + r.totalHours + '</td>';
      html += '<td>' + r.statuses.map(st => '<span class="record-status ' + statusClass(st) + '">' + escapeHtml(st) + '</span> ').join('') + '</td></tr>';
    });
    html += '<tr class="total-row"><td><strong>日总计</strong></td>';
    d.dailyTotals.forEach(t => { html += '<td class="num"><strong>' + t + '</strong></td>'; });
    html += '<td class="num"><strong>' + d.grandTotal + '</strong></td><td></td></tr>';
    html += '</tbody></table></div>';

    if (slideDir) {
      const exitClass = slideDir === 'left' ? 'slide-exit-left' : 'slide-exit-right';
      const enterClass = slideDir === 'left' ? 'slide-enter-right' : 'slide-enter-left';
      c.classList.add(exitClass);
      setTimeout(() => {
        c.classList.remove(exitClass);
        c.innerHTML = html;
        c.classList.add(enterClass);
        setTimeout(() => c.classList.remove(enterClass), 350);
      }, 200);
    } else {
      c.innerHTML = html;
    }
  } catch(e) { console.log(e); }
}

// ===== 初始化周=====
loadEntryRecords();
loadProjects();
loadCategories();
loadTasks();
initProgressSlider('inputTaskProgress');
initProgressSlider('taskProgress');

document.getElementById('btnSaveTask').addEventListener('click', async function() {
  var title = document.getElementById('taskTitle').value.trim();
  if (!title) { alert('请输入任务标题'); return; }
  var body = {
    id: editingTaskId,
    title: title,
    project: document.getElementById('taskProject').value.trim(),
    category: document.getElementById('taskCategory').value.trim(),
    description: document.getElementById('taskDescription').value.trim(),
    priority: document.getElementById('taskPriority').value,
    progress: getProgressSliderValue('taskProgress')
  };
  await api('/api/tasks', { method: editingTaskId ? 'PUT' : 'POST', body: JSON.stringify(body) });
  cancelTaskEdit();
  await loadTasks();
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
  document.getElementById('taskFormTitle').scrollIntoView({ behavior:'smooth' });
}

async function deleteTask(id) {
  if (!confirm('确认删除该任务？')) return;
  await api('/api/tasks', { method:'DELETE', body: JSON.stringify({ id: id }) });
  await loadTasks();
}

// Edit mode
var eid=null;
var eel=null;
editRecord=function(id){populateEdit(id);};

async function populateEdit(id){
var el=document.querySelector('.record-item[data-id='+String.fromCharCode(34)+id+String.fromCharCode(34)+']');
if(!el)return;
try{
var d=await api('/api/records?date='+entryDate);
var rec=d.records.find(function(r){return r.id===id;});
if(rec){
document.getElementById('inputStart').value=rec.startTime||'';
document.getElementById('inputEnd').value=rec.endTime||'';
document.getElementById('inputProject').value=rec.project||'';
document.getElementById('inputCategory').value=rec.category||'';
document.getElementById('inputContent').value=rec.content||'';
document.getElementById('inputSummary').value=rec.summary||'';
document.getElementById('inputStatus').value=rec.status||'已完成';
document.getElementById('inputNote').value=rec.note||'';
await loadTasks();
if(rec.taskId){
var sel=document.getElementById('inputTask');
if(!tasks.some(function(t){return t.id===rec.taskId;})){
sel.innerHTML += '<option value="'+escapeHtml(rec.taskId)+'">'+escapeHtml(rec.taskTitle||'历史任务')+'</option>';
}
sel.value=rec.taskId;
}
setProgressSlider(document.getElementById('inputTaskProgress'), rec.taskProgress||0, true);
}
}catch(e){console.log(e);}
updateHoursDisplay();eid=id;eel=el;
document.getElementById('btnAddRecord').disabled=true;
document.getElementById('btnModifyRecord').style.display='';
document.getElementById('btnCancelEdit').style.display='';
document.querySelector('.card-header').scrollIntoView({behavior:'smooth'});
}
function cancelEdit(){
eid=null;eel=null;
document.getElementById('inputContent').value='';
document.getElementById('inputProject').value='';
document.getElementById('inputNote').value='';
document.getElementById('inputTask').value='';
setProgressSlider(document.getElementById('inputTaskProgress'), 0, true);
document.getElementById('btnAddRecord').disabled=false;
document.getElementById('btnModifyRecord').style.display='none';
document.getElementById('btnCancelEdit').style.display='none';
}

function updateRecord(){
if(!eid)return;
var st=document.getElementById('inputStart').value;
var et=document.getElementById('inputEnd').value;
var project=document.getElementById('inputProject').value.trim();
var cat=document.getElementById('inputCategory').value.trim();
var ct=document.getElementById('inputContent').value.trim();
var sts=document.getElementById('inputStatus').value;
var nt=document.getElementById('inputNote').value.trim();
var sum=document.getElementById('inputSummary').value.trim();
var task=selectedTask();
var taskProgress=task?getProgressSliderValue('inputTaskProgress'):0;
if(!project){alert('Please enter project');return}
if(!cat){alert('Please enter category');return}
if(!ct){alert('input ct');return}
if(!sum){alert('请输入相关模块');return}
api('/api/records',{method:'PUT',body:JSON.stringify({id:eid,date:entryDate,startTime:st,endTime:et,project:project,category:cat,content:ct,status:sts,note:nt,summary:sum,taskId:task?task.id:'',taskTitle:task?task.title:'',taskProgress:taskProgress})}).then(function(){cancelEdit();loadEntryRecords();loadProjects();loadCategories();loadTasks();});
}

document.getElementById('btnModifyRecord').addEventListener('click',updateRecord);
document.getElementById('btnCancelEdit').addEventListener('click',cancelEdit);
document.getElementById('entryRecordList').addEventListener('click',function(e){
if(e.target.closest('button'))return;
var b=e.target.closest('.record-body');
if(b){var item=b.closest('.record-item');if(item&&item.dataset.id)populateEdit(item.dataset.id);}
});

// Text report
var textMonday=getWeekMonday(new Date());textMonday.setDate(textMonday.getDate()-7);
document.getElementById('textThisWeek').addEventListener('click',function(){textMonday=getWeekMonday(new Date());renderTextReport();});
document.getElementById('textLastWeek').addEventListener('click',function(){textMonday=getWeekMonday(new Date());textMonday.setDate(textMonday.getDate()-7);renderTextReport();});
document.getElementById('textPrev').addEventListener('click',function(){textMonday.setDate(textMonday.getDate()-7);renderTextReport();});
document.getElementById('textNext').addEventListener('click',function(){textMonday.setDate(textMonday.getDate()+7);renderTextReport();});
async function renderTextReport(){
var start=formatDate(textMonday);var end=formatDate(getWeekEnd(textMonday));
document.getElementById('textLabel').textContent=weekLabel(textMonday);
try{var d=await api('/api/weekly-text?start='+start+'&end='+end);document.getElementById('textContent').value=d.text||'No records';}catch(e){document.getElementById('textContent').value='Load failed';}
}
document.getElementById('btnCopyText').addEventListener('click',function(){var ta=document.getElementById('textContent');ta.select();ta.setSelectionRange(0,99999);navigator.clipboard.writeText(ta.value);var btn=this;btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy';},2000);});

 // ===== splash overlay =====
 document.getElementById('splashConfirm').addEventListener('click', function() {
   var overlay = document.getElementById("splashOverlay");
   // slide up & fade out
   overlay.style.transition = 'transform 0.5s ease, opacity 0.5s ease';
   overlay.style.transform = 'translateY(-100vh)';
   overlay.style.opacity = '0';
   // remove from DOM flow after transition
   setTimeout(function() {
     overlay.style.display = 'none';
   }, 600);
 });
