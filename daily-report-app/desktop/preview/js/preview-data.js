/* Synthetic, memory-only API for opening this preview directly from a file. */
(function() {
  var counter = 100;
  var records = new Map();
  var projects = ['JM', '公司内部'];
  var categories = ['处理反馈问题', '重点工作', '总结和文档', '会议', '其他'];
  var pushConfig = { channel: 'serverchan', serverchanKey: '', wecomWebhook: '', enabled: false };
  var tasks = [
    { id: 'preview-task-1', title: '包装产量报表口径核对', project: 'JM', category: '重点工作', description: '核对车间汇总结果，补充不同班组的验证案例。', priority: 'important', progress: 75, status: 'pending' },
    { id: 'preview-task-2', title: '订单包装计算器交互完善', project: 'JM', category: '重点工作', description: '整理输入校验和计算结果的展示细节。', priority: 'normal', progress: 50, status: 'pending' },
    { id: 'preview-task-3', title: '日报与周报工作流整理', project: '公司内部', category: '总结和文档', description: '补充操作说明与本周问题复盘。', priority: 'normal', progress: 25, status: 'pending' },
    { id: 'preview-task-4', title: '现场问题回访', project: 'JM', category: '处理反馈问题', description: '复查反馈记录并确认处理结果。', priority: 'urgent', progress: 0, status: 'pending' },
    { id: 'preview-task-5', title: '历史报表验证案例归档', project: '公司内部', category: '总结和文档', description: '已整理演示用的验证案例与操作记录。', priority: 'normal', progress: 100, status: 'completed' }
  ];

  function dateString(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function hours(start, end) {
    var minutes = function(value) {
      var parts = String(value).split(':').map(Number);
      return parts[0] * 60 + parts[1];
    };
    return Math.round(Math.max(0, minutes(end) - minutes(start)) / 60 * 100) / 100;
  }
  function rounded(value) { return Math.round(value * 100) / 100; }
  function byDate(date) {
    if (!records.has(date)) records.set(date, []);
    return records.get(date);
  }
  function datesBetween(start, end) {
    var days = [];
    for (var day = new Date(start + 'T12:00:00'); day <= new Date(end + 'T12:00:00'); day.setDate(day.getDate() + 1)) {
      days.push(dateString(day));
    }
    return days;
  }

  var sampleRows = [
    ['08:30', '09:15', 'JM', '处理反馈问题', '生产报表问题回访', '复查昨日反馈的班组数据，核对查询条件与展示结果。', '已完成', '', 0],
    ['09:15', '11:15', 'JM', '重点工作', '包装产量统计', '梳理车间与班组的统计口径，补充汇总结果的验证案例。', '开展中', 'preview-task-1', 75],
    ['11:15', '12:00', '公司内部', '总结和文档', '开发文档整理', '记录本轮排查结论，完善后续验证清单与操作说明。', '已完成', 'preview-task-3', 25],
    ['14:00', '15:30', 'JM', '重点工作', '订单包装计算器', '核对纸张与薄膜用量的展示结果，完善输入校验。', '开展中', 'preview-task-2', 50]
  ];
  var monday = new Date();
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  for (var offset = -7; offset < 6; offset++) {
    var sampleDate = new Date(monday);
    sampleDate.setDate(monday.getDate() + offset);
    if (sampleDate.getDay() === 0) continue;
    var date = dateString(sampleDate);
    records.set(date, sampleRows.slice(0, sampleDate.getDay() === 6 ? 2 : 4).map(function(row, index) {
      var task = tasks.find(function(item) { return item.id === row[7]; });
      return {
        id: 'preview-' + date + '-' + index, startTime: row[0], endTime: row[1], hours: hours(row[0], row[1]),
        project: row[2], category: row[3], summary: row[4], content: row[5], status: row[6],
        note: index === 1 ? '下一步：补充边界场景，复核分类与合计。' : '',
        taskId: row[7], taskTitle: task ? task.title : '', taskProgress: row[8]
      };
    }));
  }

  function dailySummary(date) {
    var groups = new Map();
    byDate(date).forEach(function(record) {
      var category = record.category || '(未分类)';
      if (!groups.has(category)) groups.set(category, { category: category, totalHours: 0, statuses: [], items: [] });
      var group = groups.get(category);
      group.totalHours = rounded(group.totalHours + record.hours);
      if (record.status && !group.statuses.includes(record.status)) group.statuses.push(record.status);
      group.items.push(Object.assign({}, record, { timeStr: record.startTime + '-' + record.endTime }));
    });
    var summary = Array.from(groups.values()).sort(function(a, b) { return b.totalHours - a.totalHours; });
    return { date: date, summary: summary, grandTotal: rounded(summary.reduce(function(sum, group) { return sum + group.totalHours; }, 0)) };
  }

  function weeklySummary(start, end) {
    var days = datesBetween(start, end);
    var groups = new Map();
    days.forEach(function(day, index) {
      byDate(day).forEach(function(record) {
        var category = record.category || '(未分类)';
        if (!groups.has(category)) groups.set(category, { category: category, dayHours: days.map(function() { return 0; }), statuses: [] });
        var group = groups.get(category);
        group.dayHours[index] = rounded(group.dayHours[index] + record.hours);
        if (record.status && !group.statuses.includes(record.status)) group.statuses.push(record.status);
      });
    });
    var report = Array.from(groups.values()).map(function(group) {
      group.totalHours = rounded(group.dayHours.reduce(function(sum, value) { return sum + value; }, 0));
      return group;
    }).sort(function(a, b) { return b.totalHours - a.totalHours; });
    return {
      start: start, end: end, weekDays: days, dayLabels: ['周一', '周二', '周三', '周四', '周五', '周六'].slice(0, days.length),
      report: report, dailyTotals: days.map(function(day) { return dailySummary(day).grandTotal; }),
      grandTotal: rounded(report.reduce(function(sum, group) { return sum + group.totalHours; }, 0))
    };
  }

  function weeklyText(start, end) {
    var groups = new Map();
    datesBetween(start, end).forEach(function(day) {
      byDate(day).forEach(function(record) {
        var name = record.summary || '未关联模块';
        if (!groups.has(name)) groups.set(name, { module: name, hours: 0, items: [] });
        var group = groups.get(name);
        group.hours = rounded(group.hours + record.hours);
        group.items.push(record.content + '（工作分类：' + record.category +
          (record.taskTitle ? '；关联任务：' + record.taskTitle + '（完成度 ' + record.taskProgress + '%）' : '') + '）');
      });
    });
    var items = Array.from(groups.values()).sort(function(a, b) { return b.hours - a.hours; });
    var total = rounded(items.reduce(function(sum, item) { return sum + item.hours; }, 0));
    var text = start + ' 至 ' + end + ' 工作周报\n----------------------------------------\n总时长：' + total + 'h\n\n';
    items.forEach(function(item) {
      text += '【总时长 ' + item.hours + 'h】' + item.module + '\n';
      item.items.forEach(function(content, index) { text += (index + 1) + ') ' + content + '\n'; });
      text += '\n';
    });
    return { text: text, items: items, total: total };
  }

  function changeCollection(collection, body, method) {
    var index = collection.findIndex(function(item) { return item.id === body.id; });
    if (method === 'DELETE') {
      if (index < 0) throw new Error('未找到');
      collection.splice(index, 1);
      return null;
    }
    if (method === 'PUT' && index < 0) throw new Error('未找到');
    var item = Object.assign({}, index >= 0 ? collection[index] : {}, body);
    if (method === 'POST') {
      item.id = 'preview-new-' + (++counter);
      collection.push(item);
    } else {
      collection[index] = item;
    }
    return item;
  }

  function route(url, method, body) {
    var pathname = url.pathname;
    var date = url.searchParams.get('date') || dateString(new Date());
    if (pathname === '/api/records') {
      var collection = byDate(body.date || date);
      if (method === 'GET') return { date: date, records: collection };
      var record = changeCollection(collection, body, method);
      if (record) {
        record.hours = hours(record.startTime, record.endTime);
        var linked = tasks.find(function(task) { return task.id === record.taskId; });
        if (linked) { linked.progress = record.taskProgress || 0; linked.status = linked.progress === 100 ? 'completed' : 'pending'; }
      }
      return { success: true, record: record };
    }
    if (pathname === '/api/tasks') {
      if (method === 'GET') return { tasks: tasks };
      var task = changeCollection(tasks, body, method);
      if (task) task.status = Number(task.progress) === 100 ? 'completed' : 'pending';
      return { success: true, task: task };
    }
    if (pathname === '/api/projects' || pathname === '/api/categories') {
      var isProject = pathname === '/api/projects';
      var options = isProject ? projects : categories;
      var name = isProject ? 'projects' : 'categories';
      var value = String(isProject ? body.project || '' : body.category || '').trim();
      if (method === 'POST' && value && !options.includes(value)) options.push(value);
      if (method === 'DELETE' && options.includes(value)) options.splice(options.indexOf(value), 1);
      var result = { success: true, saved: options };
      result[name] = options;
      return result;
    }
    if (pathname === '/api/daily-summary') return dailySummary(date);
    if (pathname === '/api/weekly-summary') return weeklySummary(url.searchParams.get('start'), url.searchParams.get('end'));
    if (pathname === '/api/weekly-text') return weeklyText(url.searchParams.get('start'), url.searchParams.get('end'));
    if (pathname === '/api/push/config') {
      if (method === 'POST') { pushConfig = Object.assign({}, body); return { success: true, config: pushConfig }; }
      return pushConfig;
    }
    if (pathname === '/api/push/test') {
      return { success: false, message: '演示页面不会发送微信消息，设置仅在本次预览中保存。' };
    }
    if (pathname === '/api/open-folder') {
      window.alert('演示页面使用示例数据；打开本地文件夹请使用正式程序。');
      return { success: true };
    }
    if (pathname === '/api/dates') return { dates: Array.from(records.keys()).sort() };
    throw new Error('演示接口不存在');
  }

  // Never forward preview requests to a local service or an external endpoint.
  window.fetch = async function(input, options) {
    var url = new URL(String(input), 'https://preview.invalid');
    if (url.origin !== 'https://preview.invalid' || !url.pathname.startsWith('/api/')) {
      throw new Error('此演示不连接外部服务');
    }
    var method = options && options.method || 'GET';
    var body = options && options.body ? JSON.parse(options.body) : {};
    try {
      return new Response(JSON.stringify(route(url, method, body)), {
        status: method === 'POST' && /^\/api\/(records|tasks)$/.test(url.pathname) ? 201 : 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 404, headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }
  };
})();
