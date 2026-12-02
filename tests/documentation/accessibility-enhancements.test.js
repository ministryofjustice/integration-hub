const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const script = fs.readFileSync(
  path.join(__dirname, '../../source/javascripts/accessibility-enhancements.js'),
  'utf8'
)

class Element {
  constructor (tag, text = '') {
    this.tagName = tag.toUpperCase()
    this.textContent = text
    this._attrs = new Map()
    this.children = []
    this.parentNode = null
  }

  get attributes () {
    return Array.from(this._attrs.entries()).map(([name, value]) => ({ name, value }))
  }

  get firstChild () { return this.children[0] || null }

  setAttribute (name, value) { this._attrs.set(name, value) }
  getAttribute (name) { return this._attrs.has(name) ? this._attrs.get(name) : null }
  removeAttribute (name) { this._attrs.delete(name) }

  appendChild (child) {
    if (child.parentNode) {
      const idx = child.parentNode.children.indexOf(child)
      if (idx !== -1) child.parentNode.children.splice(idx, 1)
    }
    child.parentNode = this
    this.children.push(child)
    return child
  }

  replaceChild (replacement, oldChild) {
    const idx = this.children.indexOf(oldChild)
    assert.notEqual(idx, -1)
    replacement.parentNode = this
    oldChild.parentNode = null
    this.children[idx] = replacement
    return oldChild
  }

  querySelectorAll (selector) {
    assert.equal(selector, 'h3.search-result__title')
    const matches = []
    function walk (el) {
      for (const child of el.children) {
        if (child.tagName === 'H3' && (child.getAttribute('class') || '').split(/\s+/).includes('search-result__title')) {
          matches.push(child)
        }
        walk(child)
      }
    }
    walk(this)
    return matches
  }
}

function initialise ({ searchInput = null, byId = {}, resultsContent = null } = {}) {
  const ready = []
  let observerCallback = null
  const document = {
    getElementById: id => {
      if (id === 'search') return searchInput
      return byId[id] || null
    },
    querySelector: selector => {
      assert.equal(selector, '#search-results .search-results__content')
      return resultsContent
    },
    createElement: tag => new Element(tag)
  }

  class FakeMutationObserver {
    constructor (callback) { observerCallback = callback }
    observe () {}
  }

  vm.runInNewContext(script, {
    $: cb => ready.push(cb),
    document,
    MutationObserver: FakeMutationObserver
  })
  ready.forEach(cb => cb())
  return { triggerMutation: () => observerCallback && observerCallback() }
}

test('adds tabindex="-1" to main content for skip-link focus when absent', () => {
  const main = new Element('main')

  initialise({ byId: { content: main } })

  assert.equal(main.getAttribute('tabindex'), '-1')
})

test('preserves existing tabindex on main content', () => {
  const main = new Element('main')
  main.setAttribute('tabindex', '0')

  initialise({ byId: { content: main } })

  assert.equal(main.getAttribute('tabindex'), '0')
})

test('removes aria-controls when the referenced search-results element does not exist', () => {
  const input = new Element('input')
  input.setAttribute('aria-controls', 'search-results')

  initialise({ searchInput: input })

  assert.equal(input.getAttribute('aria-controls'), null)
})

test('preserves aria-controls when the referenced search-results element exists', () => {
  const input = new Element('input')
  input.setAttribute('aria-controls', 'search-results')
  const results = new Element('div')

  initialise({ searchInput: input, byId: { 'search-results': results } })

  assert.equal(input.getAttribute('aria-controls'), 'search-results')
})

test('promotes search result headings from h3 to h2 initially and on async updates', () => {
  const resultsContent = new Element('div')
  const list = resultsContent.appendChild(new Element('ul'))
  const item1 = list.appendChild(new Element('li'))
  const h3First = item1.appendChild(new Element('h3'))
  h3First.setAttribute('class', 'search-result__title')
  const link1 = h3First.appendChild(new Element('a', 'Push to SFTP'))

  const { triggerMutation } = initialise({ resultsContent })

  assert.equal(item1.children[0].tagName, 'H2')
  assert.equal(item1.children[0].getAttribute('class'), 'search-result__title')
  assert.equal(item1.children[0].children[0], link1)

  const item2 = list.appendChild(new Element('li'))
  const h3Second = item2.appendChild(new Element('h3'))
  h3Second.setAttribute('class', 'search-result__title')
  const link2 = h3Second.appendChild(new Element('a', 'Push to S3'))
  triggerMutation()

  assert.equal(item2.children[0].tagName, 'H2')
  assert.equal(item2.children[0].children[0], link2)
})
