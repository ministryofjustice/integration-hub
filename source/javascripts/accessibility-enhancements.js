$(function () {
  'use strict'

  var mainContent = document.getElementById('content')
  if (mainContent && !mainContent.getAttribute('tabindex')) {
    mainContent.setAttribute('tabindex', '-1')
  }

  var searchInput = document.getElementById('search')
  if (searchInput && searchInput.getAttribute('aria-controls')) {
    var validIds = searchInput.getAttribute('aria-controls')
      .trim()
      .split(/\s+/)
      .filter(function (id) {
        return id && document.getElementById(id)
      })
    if (validIds.length) {
      searchInput.setAttribute('aria-controls', validIds.join(' '))
    } else {
      searchInput.removeAttribute('aria-controls')
    }
  }

  var resultsContent = document.querySelector('#search-results .search-results__content')
  if (!resultsContent) return

  function promoteResultHeadings () {
    var headings = resultsContent.querySelectorAll('h3.search-result__title')
    Array.prototype.forEach.call(headings, function (heading) {
      var replacement = document.createElement('h2')
      Array.prototype.forEach.call(heading.attributes, function (attr) {
        replacement.setAttribute(attr.name, attr.value)
      })
      while (heading.firstChild) {
        replacement.appendChild(heading.firstChild)
      }
      heading.parentNode.replaceChild(replacement, heading)
    })
  }

  promoteResultHeadings()

  if (typeof MutationObserver !== 'undefined') {
    var observer = new MutationObserver(promoteResultHeadings)
    observer.observe(resultsContent, { childList: true, subtree: true })
  }
})
