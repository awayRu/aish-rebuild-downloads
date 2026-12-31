const group = document.querySelector('.picks')
const rows = [...document.querySelectorAll('.model-list article')]
const options = [...group.querySelectorAll('button')]
const counter = document.querySelector('.meter')
const searchBox = document.querySelector('.model-query')
const search = searchBox.querySelector('input')
const reset = document.querySelector('.reset-models')
const clean = value => value.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim()
const descriptions = rows.map(row => clean([row.querySelector('h2').textContent, row.querySelector('p').textContent, row.dataset.terms].join(' ')))
let active = 'all'
function show(filter) {
  if (!options.some(button => button.dataset.filter === filter)) filter = 'all'
  for (const option of options) {
    option.setAttribute('aria-pressed', String(option.dataset.filter === filter))
  }
  active = filter
  const parts = clean(search.value).split(/\s+/)
  let count = 0
  rows.forEach((row, i) => {
    row.hidden = (filter !== 'all' && ![row.dataset.plan, row.dataset.type].includes(filter)) ||
      parts.some(term => !descriptions[i].includes(term))
    if (!row.hidden) count++
    if (row.hidden) row.querySelector('details').open = false
  })
  reset.hidden = !clean(search.value) && filter === 'all'
  counter.textContent = !count ? 'Совпадений нет. Попробуйте другое слово или измените фильтр.' :
    'В каталоге ' + count + ' из ' + rows.length + (filter === 'paid' ? ' · В Premium также входят все бесплатные модели.' : '')
}
searchBox.hidden = false
search.addEventListener('input', () => show(active))
reset.addEventListener('click', () => {
  search.value = ''
  show('all')
  history.replaceState(null, '', location.pathname + location.search)
  search.focus()
})
for (const example of document.querySelectorAll('.model-example')) {
  const button = example.querySelector('button')
  const prompt = example.querySelector('p')
  const status = example.querySelector('[role=status]')
  button.hidden = false
  example.addEventListener('toggle', () => {
    status.textContent = ''
    if (!example.open) return
    for (const other of document.querySelectorAll('.model-example[open]')) {
      if (other !== example) other.open = false
    }
  })
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(prompt.textContent)
      status.textContent = 'Пример скопирован'
    } catch {
      const selection = window.getSelection()
      const range = document.createRange()
      range.selectNodeContents(prompt)
      selection.removeAllRanges()
      selection.addRange(range)
      status.textContent = 'Текст выделен. Выберите «Копировать».'
    }
  })
}
for (const option of options) {
  option.addEventListener('click', () => {
    const filter = option.dataset.filter
    show(filter)
    history.replaceState(null, '', filter === 'all' ? location.pathname : '#' + filter)
  })
}
group.hidden = false
show(location.hash.slice(1))
window.addEventListener('hashchange', () => show(location.hash.slice(1)))
