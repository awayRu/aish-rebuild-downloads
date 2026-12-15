const group = document.querySelector('.picks')
const rows = [...document.querySelectorAll('.model-list article')]
const options = [...group.querySelectorAll('button')]
const counter = document.querySelector('.meter')
function show(filter) {
  if (!options.some(button => button.dataset.filter === filter)) filter = 'all'
  for (const option of options) {
    option.setAttribute('aria-pressed', String(option.dataset.filter === filter))
  }
  for (const row of rows) {
    row.hidden = filter !== 'all' && ![row.dataset.plan, row.dataset.type].includes(filter)
  }
  counter.textContent = filter === 'paid' ? 'Только в Premium · ' + rows.filter(row => !row.hidden).length + '. Бесплатные модели тоже остаются доступны.' :
    'Доступно моделей · ' + rows.filter(row => !row.hidden).length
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
