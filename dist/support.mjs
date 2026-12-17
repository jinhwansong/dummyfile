import { onLocaleChange, t } from './i18n.mjs?v=sampledeck-11';

// Set only public project URLs. Empty entries never load external services.
const providers = [
  ['GitHub Sponsors', 'github.com', 'https://github.com/sponsors/jinhwansong'],
  ['GitHub ★ Star (SampleDeck)', 'github.com', 'https://github.com/jinhwansong/dummyfile'],
  ['Buy Me a Coffee', 'buymeacoffee.com', ''],
  ['Fairy', 'fairy.hada.io', ''],
];
function renderSupport() {
  const container = document.querySelector('#providers');
  container.replaceChildren();
  let enabled = false;
  for (const [name, host, link] of providers) {
    let url;
    try {
      url = new URL(link);
    } catch {}
    const active =
      url?.protocol === 'https:' &&
      [host, 'www.' + host].includes(url.hostname) &&
      url.pathname !== '/' &&
      !url.username &&
      !url.password;
    const item = document.createElement(active ? 'a' : 'div');
    item.textContent = name;
    const hint = document.createElement('small');
    hint.textContent = active ? t('새 탭에서 열기 ↗', 'Open in new tab ↗') : t('준비 중', 'Coming soon');
    item.append(hint);
    if (active) {
      item.href = url.href;
      item.target = '_blank';
      item.rel = 'noopener noreferrer';
      enabled = true;
    }
    container.append(item);
  }
  document.querySelector('#support-description').textContent = enabled
    ? t('원하는 후원처를 선택하세요. 후원은 해당 서비스에서 진행됩니다.', 'Choose a platform to support the developer.')
    : t('후원 페이지를 준비하고 있어요. 아직 결제는 진행되지 않습니다.', 'Support links are not enabled yet.');
}

let botTypeTimer = null;
let botStartTimer = null;

function keystrokeDelay(ch, i) {
  if (ch === '!' || ch === '·' || ch === ',' || ch === '.') return 170;
  if (ch === ' ') return 105;
  const cadence = [48, 82, 54, 94, 44, 70, 88, 52];
  return cadence[i % cadence.length];
}

function playRobotBubbleTyping() {
  const bubble = document.querySelector('#robot-bubble');
  const robotSay = document.querySelector('#robot-say');
  if (!bubble || !robotSay) return;
  clearTimeout(botStartTimer);
  clearTimeout(botTypeTimer);
  let closed = false;
  try {
    if (sessionStorage.getItem('sd-bot-bubble') === 'closed') closed = true;
  } catch {}
  if (closed) {
    bubble.hidden = true;
    return;
  }
  const full = t('삐빅! 커피 한 잔 후원해줘 ♥', 'BEEP! Fuel this free deck ♥');
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    bubble.hidden = false;
    robotSay.textContent = full;
    return;
  }
  bubble.hidden = true;
  robotSay.textContent = '';
  let idx = 0;
  botStartTimer = setTimeout(() => {
    bubble.hidden = false;
    const tick = () => {
      idx += 1;
      if (idx < full.length) {
        robotSay.textContent = full.slice(0, idx);
        botTypeTimer = setTimeout(tick, keystrokeDelay(full[idx - 1], idx));
      } else {
        robotSay.textContent = full;
      }
    };
    botTypeTimer = setTimeout(tick, 120);
  }, 1500);
}

function syncRobotLabels() {
  const robotBtn = document.querySelector('#robot-btn');
  if (robotBtn) {
    const label = t('개발자 후원하기', 'Support developer');
    robotBtn.setAttribute('aria-label', label);
    robotBtn.title = label;
  }
  playRobotBubbleTyping();
}
renderSupport();
syncRobotLabels();
onLocaleChange(() => {
  renderSupport();
  syncRobotLabels();
});
const openDonate = () => document.querySelector('#donate')?.showModal();
document.querySelector('#support').onclick = openDonate;
if (document.querySelector('#robot-btn')) document.querySelector('#robot-btn').onclick = openDonate;
if (document.querySelector('#robot-say')) document.querySelector('#robot-say').onclick = openDonate;
if (document.querySelector('#robot-dismiss') && document.querySelector('#robot-bubble')) {
  document.querySelector('#robot-dismiss').onclick = () => {
    clearTimeout(botStartTimer);
    clearTimeout(botTypeTimer);
    document.querySelector('#robot-bubble').hidden = true;
    try {
      sessionStorage.setItem('sd-bot-bubble', 'closed');
    } catch {}
  };
}
