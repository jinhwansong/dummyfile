// Optional, facilitated usability check. No analytics requests or visitor identifiers.
const storageKey = 'sd-upload-study-v1';
const params = new URLSearchParams(location.search);
const en = document.documentElement.lang.startsWith('en');
const channels = ['github', 'devto', 'qa', 'okky', 'internal'];

const help = document.querySelector('.upload-help');
if (help) {
  const preset = new URLSearchParams(location.hash.slice(1));
  const url = new URL(help.href);
  if (preset.get('unit') === 'MiB') url.searchParams.set('unit', 'MiB');
  if (preset.get('rule') === 'lt') url.searchParams.set('rule', 'lt');
  help.href = url.href;
}

function setup() {
  const guide = document.getElementById('upload-limits');
  let record;
  try {
    record = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return;
  }
  if (!record && !(guide && params.get('study') === '1')) return;
  const box = document.createElement('aside');
  const status = document.createElement('p');
  const button = document.createElement('button');
  status.setAttribute('role', 'status');
  button.type = 'button';
  button.className = guide ? 'nuri-btn nuri-btn--secondary' : '';
  box.append(status, button);
  (guide || document.getElementById('generator')).prepend(box);

  function render() {
    button.textContent = record ? (en ? 'End and erase' : '종료하고 지우기') : (en ? 'Start local check' : '이 탭에서 기록 시작');
    if (!record) {
      status.textContent = en
        ? 'Optional test. This tab records the channel, guide visit, preset opened and ZIP created. Nothing is sent.'
        : '선택 사항입니다. 이 탭에만 유입 경로, 가이드 방문, 설정 열기, ZIP 생성 여부를 기록합니다. 외부로 전송하지 않습니다.';
      return;
    }
    const labels = en ? ['Guide', 'Preset', 'ZIP created'] : ['가이드', '설정 열기', 'ZIP 생성'];
    status.textContent = [record.channel, ...labels.slice(0, record.step)].join(' · ');
  }
  function save(next) {
    try {
      if (next) sessionStorage.setItem(storageKey, JSON.stringify(next));
      else sessionStorage.removeItem(storageKey);
      record = next;
      if (!record && !guide) box.hidden = true;
      render();
    } catch {
      status.textContent = en ? 'Tab storage unavailable.' : '탭 저장소를 사용할 수 없습니다.';
    }
  }
  button.onclick = () => {
    const source = params.get('utm_source');
    save(record ? null : { channel: channels.includes(source) ? source : 'other', step: 1 });
  };
  const preset = () => document.getElementById('task')?.value === 'boundary'
    && document.getElementById('size')?.value === '10'
    && ['MB', 'MiB'].includes(document.getElementById('unit')?.value)
    && document.querySelector('input[name="format"]:checked')?.value === 'pdf';
  if (!guide && record?.step === 1 && preset()) save({ ...record, step: 2 });
  document.addEventListener('sampledeck:boundary-ready', () => {
    if (record?.step === 2 && preset()) save({ ...record, step: 3 });
  });
  window.addEventListener('pageshow', () => {
    try {
      record = JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      box.hidden = true;
      return;
    }
    box.hidden = !record && !(guide && params.get('study') === '1');
    render();
  });
  render();
}

// Do not insert controls into server-rendered HTML until React has hydrated it.
const section = document.getElementById('upload-limits');
if (section && !section.dataset.ready) {
  document.addEventListener('sampledeck:guide-ready', setup, { once: true });
} else if (section || document.readyState === 'complete') setup();
else window.addEventListener('load', setup, { once: true });
