import { onLocaleChange, t } from './i18n.mjs?v=sampledeck-13';

// Set only public project URLs. Empty entries never load external services.
const providers = [
  ['GitHub Sponsors', 'github.com', 'https://github.com/sponsors/jinhwansong'],
  ['GitHub ★ Star (SampleDeck)', 'github.com', 'https://github.com/jinhwansong/dummyfile'],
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
    if (!active) continue;
    const item = document.createElement('a');
    item.textContent = name;
    const hint = document.createElement('small');
    hint.textContent = t('새 탭에서 열기 ↗', 'Open in new tab ↗');
    item.append(hint);
    item.href = url.href;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
    enabled = true;
    container.append(item);
  }
  document.querySelector('#support-description').textContent = enabled
    ? t('원하는 후원처를 선택하세요. 후원은 해당 서비스에서 진행됩니다.', 'Choose a platform to support the developer.')
    : t('후원 페이지를 준비하고 있어요. 아직 결제는 진행되지 않습니다.', 'Support links are not enabled yet.');
}

function syncRobotLabels() {
  const robotBtn = document.querySelector('#robot-btn');
  if (robotBtn) {
    const label = t('개발자 후원하기', 'Support developer');
    robotBtn.setAttribute('aria-label', label);
    robotBtn.title = label;
  }
}
renderSupport();
syncRobotLabels();
onLocaleChange(() => {
  renderSupport();
  syncRobotLabels();
});
const openDonate = () => document.querySelector('#donate')?.showModal();
if (document.querySelector('#robot-btn')) document.querySelector('#robot-btn').onclick = openDonate;
