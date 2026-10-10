const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(`${__dirname}/../src/content.js`, 'utf8');
const targetClass = 'linuxdo-title-privacy-blur-target';

// Supply layout measurements without a browser; execute the entire content script.
// These tests cover detection, not browser CSS rendering or DOM selector matching.
function detect({ left = 200, top = 20, width = 300, header = true,
  pathname = '/t/topic/123' } = {}) {
  const classes = new Set();
  const text = {
    textContent: 'Topic title',
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name)
    },
    style: { setProperty() {}, removeProperty() {} }
  };
  const link = {
    textContent: 'Topic title',
    childNodes: [],
    children: [text],
    getBoundingClientRect: () => ({ left, top, width, height: 24 }),
    matches: () => true,
    closest: () => header ? {} : null,
    querySelector: () => null
  };
  runInNewContext(source, {
    location: { pathname, href: `https://linux.do${pathname}` },
    document: {
      documentElement: {},
      querySelectorAll(selector) {
        if (selector === `.${targetClass}`) {
          return classes.has(targetClass) ? [text] : [];
        }
        if (selector === '.linuxdo-title-privacy-blur-text') return [];
        return [link];
      }
    },
    Node: { TEXT_NODE: 3 },
    getComputedStyle: () => ({ color: 'rgb(0, 0, 0)' }),
    window: { addEventListener() {} },
    MutationObserver: class { observe() {} },
    setInterval() {}
  });
  return classes.has(targetClass);
}

test('blurs header titles in narrow and centered wide layouts', () => {
  for (const left of [200, 420, 520, 900]) {
    assert.equal(detect({ left }), true, `title at x=${left}`);
  }
});

test('does not blur titles below the header, outside headers, or on lists', () => {
  assert.equal(detect({ left: 520, top: 240 }), false);
  assert.equal(detect({ header: false }), false);
  assert.equal(detect({ pathname: '/latest' }), false);
  assert.equal(detect({ width: 0 }), false);
  assert.equal(detect({ top: -30 }), false);
});
