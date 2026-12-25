// Keep anchors and keyboard focus below the header, including enlarged text.
const header = document.querySelector('.tool-header');
const menu = document.querySelector('.tool-menu, .tool-menu-13');
const observer = new ResizeObserver(entries => {
  for (const { target } of entries) {
    if (target === header) {
      document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
      continue;
    }
    const active = target.querySelector('[aria-current="page"]');
    if (!active) continue;
    const bar = target.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.left < bar.left || tab.right > bar.right) {
      target.scrollLeft += tab.left - bar.left - (bar.width - tab.width) / 2;
    }
  }
});
if (header) observer.observe(header);
if (menu) observer.observe(menu);
