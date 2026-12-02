$(function () {
  'use strict'

  var containers = document.querySelectorAll('.table-container')
  if (!containers.length) return

  function labelFor (container) {
    var table = container.querySelector('table')
    var caption = table && table.querySelector('caption')
    if (caption && caption.textContent.trim()) {
      return caption.textContent.trim()
    }

    var sibling = container.previousElementSibling
    while (sibling) {
      if (/^H[1-6]$/.test(sibling.tagName) && sibling.textContent.trim()) {
        return sibling.textContent.trim() + ' table'
      }
      sibling = sibling.previousElementSibling
    }

    return 'Scrollable table'
  }

  function update () {
    Array.prototype.forEach.call(containers, function (container) {
      var overflows = container.scrollWidth > container.clientWidth + 1
      if (overflows) {
        container.setAttribute('tabindex', '0')
        container.setAttribute('role', 'region')
        container.setAttribute('aria-label', labelFor(container))
      } else {
        container.removeAttribute('tabindex')
        container.removeAttribute('role')
        container.removeAttribute('aria-label')
      }
    })
  }

  update()
  window.addEventListener('resize', update)
})
