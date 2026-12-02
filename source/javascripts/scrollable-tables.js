$(function () {
  'use strict'

  var containers = document.querySelectorAll('.table-container')
  if (!containers.length) return

  function enhanceHeaderSemantics (container) {
    var table = container.querySelector('table')
    if (!table) return

    var thead = table.querySelector('thead')
    if (!thead) {
      var firstRow = table.querySelector('tr')
      var cells = firstRow ? Array.prototype.slice.call(firstRow.children) : []
      var allHeaders = cells.length > 0 && cells.every(function (cell) {
        return cell.tagName === 'TH'
      })
      if (allHeaders) {
        thead = document.createElement('thead')
        thead.appendChild(firstRow)
        table.insertBefore(thead, table.firstChild)
      }
    }

    if (thead) {
      Array.prototype.forEach.call(thead.querySelectorAll('th'), function (th) {
        if (!th.getAttribute('scope')) {
          th.setAttribute('scope', 'col')
        }
      })
    }
  }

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

  Array.prototype.forEach.call(containers, enhanceHeaderSemantics)
  update()
  window.addEventListener('resize', update)
})
