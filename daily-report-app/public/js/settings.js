// Settings module

var settingsLoaded = false;
var settingsLoadPromise = null;

function setPushStatus(message, type) {
  setFeedback('pushStatus', message, type);
}

async function loadSettings(force) {
  if (settingsLoadPromise) return settingsLoadPromise;
  if (settingsLoaded && !force) return;
  var card = document.getElementById('pushSettingsCard');
  card.setAttribute('aria-busy', 'true');
  settingsLoadPromise = api('/api/push/config').then(function(d) {
    document.getElementById('pushServerchanKey').value = d.serverchanKey || '';
    document.getElementById('pushWecomWebhook').value = d.wecomWebhook || '';
    document.getElementById('pushChannel').value = d.channel || 'serverchan';
    document.getElementById('pushEnabled').checked = !!d.enabled;
    settingsLoaded = true;
    togglePushChannel();
    setPushStatus('', '');
  }).catch(function(e) {
    setPushStatus('设置加载失败：' + errorMessage(e, '请检查本地服务后重试'), 'error');
  }).finally(function() {
    card.setAttribute('aria-busy', 'false');
    settingsLoadPromise = null;
  });
  generateSchedulerCommand();
  return settingsLoadPromise;
}

function togglePushChannel() {
  var channel = document.getElementById('pushChannel').value;
  document.getElementById('serverchanConfig').hidden = channel !== 'serverchan';
  document.getElementById('wecomConfig').hidden = channel !== 'wecom';
  markFieldInvalid('pushServerchanKey', false);
  markFieldInvalid('pushWecomWebhook', false);
}

function readPushConfig() {
  return {
    channel: document.getElementById('pushChannel').value,
    serverchanKey: document.getElementById('pushServerchanKey').value.trim(),
    wecomWebhook: document.getElementById('pushWecomWebhook').value.trim(),
    enabled: document.getElementById('pushEnabled').checked
  };
}

function validatePushConfig(config) {
  markFieldInvalid('pushServerchanKey', false);
  markFieldInvalid('pushWecomWebhook', false);
  if (!config.enabled) return true;
  if (config.channel === 'serverchan' && !config.serverchanKey) {
    markFieldInvalid('pushServerchanKey', true);
    setPushStatus('启用推送前，请填写 Server酱 SendKey', 'error');
    document.getElementById('pushServerchanKey').focus();
    return false;
  }
  if (config.channel === 'wecom' && !config.wecomWebhook) {
    markFieldInvalid('pushWecomWebhook', true);
    setPushStatus('启用推送前，请填写企微机器人 Webhook URL', 'error');
    document.getElementById('pushWecomWebhook').focus();
    return false;
  }
  if (config.channel === 'wecom' && !/^https:\/\/qyapi\.weixin\.qq\.com\/cgi-bin\/webhook\/send\?key=/.test(config.wecomWebhook)) {
    markFieldInvalid('pushWecomWebhook', true);
    setPushStatus('Webhook URL 格式不正确，请粘贴企微机器人提供的完整地址', 'error');
    document.getElementById('pushWecomWebhook').focus();
    return false;
  }
  return true;
}

document.getElementById('pushChannel').addEventListener('change', togglePushChannel);

document.getElementById('btnSavePush').addEventListener('click', async function() {
  var config = readPushConfig();
  if (!validatePushConfig(config)) return;
  var button = document.getElementById('btnSavePush');
  setButtonBusy(button, true, '正在保存...');
  setPushStatus('正在保存推送设置', 'info');
  try {
    var result = await api('/api/push/config', { method: 'POST', body: JSON.stringify(config) });
    if (!result.success) throw new Error(result.message || result.error || '服务未确认保存结果');
    settingsLoaded = true;
    setPushStatus('设置已保存', 'success');
    notify('推送设置已保存', 'success');
    generateSchedulerCommand();
  } catch(e) {
    setPushStatus('保存失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
  }
});

document.getElementById('btnTestPush').addEventListener('click', async function() {
  var button = document.getElementById('btnTestPush');
  setButtonBusy(button, true, '正在发送...');
  setPushStatus('正在检查推送设置', 'info');
  try {
    var saved = await api('/api/push/config');
    if (!saved.enabled) throw new Error('请先保存并启用推送设置');
    if (saved.channel === 'serverchan' && !saved.serverchanKey) throw new Error('请先保存 Server酱 SendKey');
    if (saved.channel === 'wecom' && !saved.wecomWebhook) throw new Error('请先保存企微机器人 Webhook URL');
    setPushStatus('正在发送测试消息', 'info');
    var result = await api('/api/push/test', { method: 'POST' });
    if (!result.success) throw new Error(result.message || result.error || '服务未确认发送结果');
    setPushStatus('测试消息已发送，请查看微信', 'success');
    notify('测试消息已发送', 'success');
  } catch(e) {
    setPushStatus('发送失败：' + errorMessage(e, '请稍后重试'), 'error');
  } finally {
    setButtonBusy(button, false);
  }
});

document.querySelectorAll('.secret-toggle').forEach(function(button) {
  button.addEventListener('click', function() {
    var input = document.getElementById(button.dataset.target);
    var revealing = input.type === 'password';
    input.type = revealing ? 'text' : 'password';
    button.textContent = revealing ? '隐藏' : '显示';
    button.setAttribute('aria-pressed', String(revealing));
  });
});

['pushServerchanKey','pushWecomWebhook'].forEach(function(id) {
  document.getElementById(id).addEventListener('input', function() {
    markFieldInvalid(id, false);
    if (document.getElementById('pushStatus').classList.contains('is-error')) setPushStatus('', '');
  });
});

function generateSchedulerCommand() {
  var urlDaily = 'http://localhost:3456/api/push/daily';
  var urlWeekly = 'http://localhost:3456/api/push/weekly';

  var cmdDaily = 'schtasks /CREATE /SC DAILY /TN DailyReportPush /TR ';
  cmdDaily += '"powershell -NoProfile -ExecutionPolicy Bypass -Command ';
  cmdDaily += "'Invoke-RestMethod -Uri " + urlDaily + " -Method GET | Out-Null'";
  cmdDaily += '"';
  cmdDaily += ' /ST 08:30 /RU SYSTEM /F';

  var cmdWeekly = 'schtasks /CREATE /SC WEEKLY /D MON /TN WeeklyReportPush /TR ';
  cmdWeekly += '"powershell -NoProfile -ExecutionPolicy Bypass -Command ';
  cmdWeekly += "'Invoke-RestMethod -Uri " + urlWeekly + " -Method GET | Out-Null'";
  cmdWeekly += '"';
  cmdWeekly += ' /ST 09:00 /F';

  document.getElementById('schedulerCommandDaily').textContent = cmdDaily;
  document.getElementById('schedulerCommandWeekly').textContent = cmdWeekly;
}

generateSchedulerCommand();
