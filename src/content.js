(() => {
  const TARGET_CLASS = 'linuxdo-title-privacy-blur-target';
  const WRAPPER_CLASS = 'linuxdo-title-privacy-blur-text';
  const TOP_LIMIT = 90;
  const URL_CHECK_INTERVAL_MS = 500;

  let scheduled = false;
  let lastUrl = location.href;

  const candidateSelector = [
    '.d-header .title',
    '.d-header .topic-title',
    '.d-header .header-title',
    '.d-header a[href*="/t/"]',
    'header .title',
    'header .topic-title',
    'header .header-title',
    'header a[href*="/t/"]',
    '[class*="sticky" i] .title',
    '[class*="sticky" i] .topic-title',
    '[class*="sticky" i] a[href*="/t/"]',
    '[class*="header" i] a[href*="/t/"]'
  ].join(',');

  function isTopicPage() {
    return location.pathname === '/t' || location.pathname.startsWith('/t/');
  }

  function isVisible(element) {
    const rect = element.getBoundingClientRect();

    return rect.width > 0 && rect.height > 0;
  }

  function isNearTop(element) {
    const rect = element.getBoundingClientRect();

    // Centered site headers move right on wide windows; their x position
    // does not determine whether they contain the sticky topic title.
    return (
      rect.top >= 0 &&
      rect.top <= TOP_LIMIT &&
      rect.left >= 0
    );
  }

  function getTopicLink(element) {
    if (element.matches('a[href*="/t/"]')) {
      return element;
    }

    return element.querySelector('a[href*="/t/"]');
  }

  function isHeaderLike(element) {
    return Boolean(
      element.closest(
        '.d-header, header, [class*="header" i], [class*="sticky" i]'
      )
    );
  }

  function hasUsefulText(element) {
    return Boolean(element.textContent && element.textContent.trim().length > 0);
  }

  function shouldBlur(element) {
    return (
      hasUsefulText(element) &&
      isVisible(element) &&
      isNearTop(element) &&
      isHeaderLike(element) &&
      Boolean(getTopicLink(element))
    );
  }

  function getDirectTextNodes(element) {
    return Array.from(element.childNodes).filter(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    );
  }

  function findTextElement(element) {
    return Array.from(element.children).find(
      (child) => child.textContent && child.textContent.trim().length > 0
    );
  }

  function ensureTextWrapper(link) {
    const existing = link.querySelector(`:scope > .${WRAPPER_CLASS}`);

    if (existing) {
      return existing;
    }

    const textNodes = getDirectTextNodes(link);

    if (textNodes.length === 0) {
      return findTextElement(link);
    }

    const wrapper = document.createElement('span');
    wrapper.className = WRAPPER_CLASS;

    textNodes[0].before(wrapper);
    textNodes.forEach((node) => wrapper.append(node));

    return wrapper;
  }

  function cleanupWrappers() {
    document.querySelectorAll(`.${WRAPPER_CLASS}`).forEach((wrapper) => {
      if (wrapper.classList.contains(TARGET_CLASS)) {
        return;
      }

      wrapper.replaceWith(...wrapper.childNodes);
    });
  }

  function updateTargets() {
    const nextTargets = new Set();

    if (isTopicPage()) {
      document.querySelectorAll(candidateSelector).forEach((element) => {
        if (!shouldBlur(element)) {
          return;
        }

        const link = getTopicLink(element);
        const target = ensureTextWrapper(link);

        if (target) {
          nextTargets.add(target);
        }
      });
    }

    document.querySelectorAll(`.${TARGET_CLASS}`).forEach((element) => {
      if (!nextTargets.has(element)) {
        element.classList.remove(TARGET_CLASS);
        element.style.removeProperty('--linuxdo-title-privacy-color');
      }
    });

    nextTargets.forEach((element) => {
      const color = getComputedStyle(element).color;

      element.style.setProperty('--linuxdo-title-privacy-color', color);
      element.classList.add(TARGET_CLASS);
    });

    cleanupWrappers();
  }

  function scheduleUpdate() {
    if (scheduled) {
      return;
    }

    scheduled = true;

    requestAnimationFrame(() => {
      scheduled = false;
      updateTargets();
    });
  }

  function checkUrlChange() {
    if (location.href === lastUrl) {
      return;
    }

    lastUrl = location.href;
    scheduleUpdate();
  }

  updateTargets();

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('popstate', scheduleUpdate);

  new MutationObserver(scheduleUpdate).observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  setInterval(checkUrlChange, URL_CHECK_INTERVAL_MS);
})();
