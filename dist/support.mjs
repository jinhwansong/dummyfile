// Set only public project URLs. Empty entries never load external services.
const providers = [
  ['GitHub Sponsors', 'github.com', ''],
  ['Buy Me a Coffee', 'buymeacoffee.com', ''],
  ['Fairy', 'fairy.hada.io', ''],
];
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
  hint.textContent = active ? '새 탭에서 열기 ↗' : '준비 중';
  item.append(hint);
  if (active) {
    item.href = url.href;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
    enabled = true;
  }
  document.querySelector('#providers').append(item);
}
document.querySelector('#support-description').textContent = enabled
  ? '원하는 후원처를 선택하세요. 후원은 해당 서비스에서 진행됩니다.'
  : '후원 페이지를 준비하고 있어요. 아직 결제는 진행되지 않습니다.';
document.querySelector('#support').onclick = () => document.querySelector('#donate').showModal();
