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
    this.scrollWidth = 0
    this.clientWidth = 0
    this.previousElementSibling = null
  }

  setAttribute (name, value) { this.attributes[name] = value }
  getAttribute (name) { return this.attributes[name] }
  removeAttribute (name) { delete this.attributes[name] }

  querySelector (selector) {
    if (selector === 'table') return this.children.find(el => el.tagName === 'TABLE') || null
    if (selector === 'caption') return this.children.find(el => el.tagName === 'CAPTION') || null
    return null
  }
}

function initialise (containers) {
  const ready = []
  const listeners = {}
  const document = {
    querySelectorAll: selector => {
      assert.equal(selector, '.table-container')
      return containers
    }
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

test('does nothing when there are no table containers', () => {
  assert.doesNotThrow(() => initialise([]))
})
