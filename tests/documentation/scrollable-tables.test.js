const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const script = fs.readFileSync(
  path.join(__dirname, '../../source/javascripts/scrollable-tables.js'),
  'utf8'
)

class Element {
  constructor (tag, text = '') {
    this.tagName = tag.toUpperCase()
    this.textContent = text
    this.attributes = {}
    this.children = []
    this.parentNode = null
    this.scrollWidth = 0
    this.clientWidth = 0
    this.previousElementSibling = null
  }

  get firstChild () { return this.children[0] || null }

  appendChild (child) {
    if (child.parentNode) {
      const idx = child.parentNode.children.indexOf(child)
      if (idx !== -1) child.parentNode.children.splice(idx, 1)
    }
    child.parentNode = this
    this.children.push(child)
    return child
  }

  insertBefore (child, reference) {
    if (child.parentNode) {
      const idx = child.parentNode.children.indexOf(child)
      if (idx !== -1) child.parentNode.children.splice(idx, 1)
    }
    child.parentNode = this
    const refIndex = reference ? this.children.indexOf(reference) : -1
    if (refIndex === -1) {
      this.children.push(child)
    } else {
      this.children.splice(refIndex, 0, child)
    }
    return child
  }

  setAttribute (name, value) { this.attributes[name] = value }
  getAttribute (name) { return this.attributes[name] }
  removeAttribute (name) { delete this.attributes[name] }

  querySelectorAll (selector) {
    const target = selector.toUpperCase()
    const matches = []
    function walk (el) {
      for (const child of el.children) {
        if (child.tagName === target) matches.push(child)
        walk(child)
      }
    }
    walk(this)
    return matches
  }

  querySelector (selector) {
    return this.querySelectorAll(selector)[0] || null
  }
}

function initialise (containers) {
  const ready = []
  const listeners = {}
  const document = {
    querySelectorAll: selector => {
      assert.equal(selector, '.table-container')
      return containers
    },
    createElement: tag => new Element(tag)
  }
  const window = {
    addEventListener: (name, cb) => { listeners[name] = cb }
  }
  vm.runInNewContext(script, {
    $: cb => ready.push(cb),
    document,
    window
  })
  ready.forEach(cb => cb())
  return { resize: () => listeners.resize && listeners.resize() }
}

test('makes overflowing table containers keyboard focusable with a heading-derived label', () => {
  const heading = new Element('h2', 'Diagnose authentication failures')
  const paragraph = new Element('p', 'Intro text')
  paragraph.previousElementSibling = heading
  const container = new Element('div')
  container.previousElementSibling = paragraph
  container.clientWidth = 290
  container.scrollWidth = 340

  initialise([container])

  assert.equal(container.getAttribute('tabindex'), '0')
  assert.equal(container.getAttribute('role'), 'region')
  assert.equal(container.getAttribute('aria-label'), 'Diagnose authentication failures table')
})

test('prefers table caption and removes focus attributes when table stops overflowing', () => {
  const table = new Element('table')
  table.children.push(new Element('caption', 'DLQ queues'))
  const container = new Element('div')
  container.children.push(table)
  container.clientWidth = 290
  container.scrollWidth = 350

  const { resize } = initialise([container])
  assert.equal(container.getAttribute('tabindex'), '0')
  assert.equal(container.getAttribute('aria-label'), 'DLQ queues')

  container.clientWidth = 760
  container.scrollWidth = 760
  resize()

  assert.equal(container.getAttribute('tabindex'), undefined)
  assert.equal(container.getAttribute('role'), undefined)
  assert.equal(container.getAttribute('aria-label'), undefined)
})

test('falls back to a generic label when no heading or caption exists', () => {
  const container = new Element('div')
  container.clientWidth = 290
  container.scrollWidth = 320

  initialise([container])

  assert.equal(container.getAttribute('tabindex'), '0')
  assert.equal(container.getAttribute('role'), 'region')
  assert.equal(container.getAttribute('aria-label'), 'Scrollable table')
})

test('promotes a leading header-only row into thead with scope="col"', () => {
  const container = new Element('div')
  const table = container.appendChild(new Element('table'))
  const tbody = table.appendChild(new Element('tbody'))
  const headerRow = tbody.appendChild(new Element('tr'))
  const h1 = headerRow.appendChild(new Element('th', 'Queue'))
  const h2 = headerRow.appendChild(new Element('th', 'Contains'))
  const dataRow = tbody.appendChild(new Element('tr'))
  dataRow.appendChild(new Element('td', 'dlq-1'))
  dataRow.appendChild(new Element('td', 'Failed events'))

  initialise([container])

  const thead = table.querySelector('thead')
  assert.ok(thead)
  assert.equal(table.children[0], thead)
  assert.equal(thead.children[0], headerRow)
  assert.equal(tbody.children.length, 1)
  assert.equal(h1.getAttribute('scope'), 'col')
  assert.equal(h2.getAttribute('scope'), 'col')
})

test('does not wrap a data-only first row into thead', () => {
  const container = new Element('div')
  const table = container.appendChild(new Element('table'))
  const tbody = table.appendChild(new Element('tbody'))
  const row = tbody.appendChild(new Element('tr'))
  row.appendChild(new Element('td', 'Value 1'))
  row.appendChild(new Element('td', 'Value 2'))

  initialise([container])

  assert.equal(table.querySelector('thead'), null)
  assert.equal(tbody.children[0], row)
})

test('does nothing when there are no table containers', () => {
  assert.doesNotThrow(() => initialise([]))
})
