// Counts stay on this page. The visible quotas and the calculation share the same source.
(() => {
  const panel = document.getElementById('estimate')
  const go = document.querySelector('.jump-estimate')
  const find = id => panel.querySelector('#est-' + id)
  const tokens = find('tokens')
  const images = find('images')
  const extra = find('extra')
  const result = panel.querySelector('.plan-output')
  const gauges = panel.querySelector('.gauges')
  const [tokensBar, imagesBar] = gauges.querySelectorAll('progress')
  const fmt = new Intl.NumberFormat('ru-RU', {useGrouping: true})
  function limits(plan) {
    const section = document.querySelector('.plan-' + plan)
    return ['tokens', 'images'].map(unit => {
      const field = section.querySelector('[data-' + unit + ']')
      const limit = Number(field.dataset[unit])
      return limit > 0 && limit === Number(field.textContent.replace(/\s+/g, '')) ? limit : NaN
    })
  }
  const free = limits('free')
  const premium = limits('premium')
  if (![...free, ...premium].every(Number.isSafeInteger) || free.some((v,i) => v > premium[i])) return

  function read(input) {
    const text = input.value.trim()
    const value = text.length <= 24 && /^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(text)
      ? Number(text.replace(/\s/g, '')) : NaN
    const valid = Number.isSafeInteger(value) && value >= 0 && value <= 999999999
    input.setAttribute('aria-invalid', String(!valid))
    if (!valid) input.setAttribute('aria-describedby', 'est-result est-explain')
    else if (input === tokens) input.setAttribute('aria-describedby', 'token-explain')
    else input.removeAttribute('aria-describedby')
    return valid ? value : null
  }
  function count(n, forms) {
    const last = n % 10
    const i = n % 100 >= 11 && n % 100 <= 14 ? 2 : last === 1 ? 0 : last >= 2 && last <= 4 ? 1 : 2
    return fmt.format(n) + ' ' + forms[i]
  }
  function showBar(bar, id, n, limit) {
    bar.max = limit
    bar.value = Math.min(n, limit)
    bar.classList.toggle('excess', n > limit)
    find(id).textContent = fmt.format(n) + ' из ' + fmt.format(limit)
  }
  function update() {
    const t = read(tokens)
    const i = read(images)
    const invalid = t === null || i === null
    gauges.hidden = invalid
    if (invalid) {
      result.dataset.result = 'error'
      find('result').textContent = t === null && i === null ? 'Проверьте оба поля' :
        t === null ? 'Проверьте число токенов' : 'Проверьте число изображений'
      find('explain').textContent = 'Введите целое число от 0 до 999 999 999. Пробелы между тысячами допустимы.'
      return
    }
    const basic = !extra.checked && t <= free[0] && i <= free[1]
    const [maxT, maxI] = basic ? free : premium
    const over = t > maxT || i > maxI
    const unitT = ['токен', 'токена', 'токенов']
    const unitI = ['изображение', 'изображения', 'изображений']
    result.dataset.result = over ? 'over' : basic ? 'free' : 'premium'
    find('result').textContent = over ? 'Выше лимитов Premium' :
      basic ? 'По лимитам хватит Free' : 'Подойдёт Premium'
    if (over) {
      const excess = []
      if (t > maxT) excess.push(count(t - maxT, unitT))
      if (i > maxI) excess.push(count(i - maxI, unitI))
      find('explain').textContent = 'Сверх дневного лимита — ' + excess.join(' и ') + '. Распределите задачи на несколько дней.'
    } else {
      const left = [count(maxT - t, unitT), count(maxI - i, unitI)]
      find('explain').textContent = t === maxT && i === maxI ? 'Оба дневных лимита будут использованы полностью.' :
        'Остаток на день — ' + left.join(' и ') + '.'
    }
    showBar(tokensBar, 'token-count', t, maxT)
    showBar(imagesBar, 'image-count', i, maxI)
  }

  panel.addEventListener('input', update)
  find('reset').addEventListener('click', () => {
    tokens.value = tokens.defaultValue
    images.value = images.defaultValue
    extra.checked = false
    update()
    tokens.focus({preventScroll:true})
    tokens.select()
  })
  window.addEventListener('pageshow', update)
  update()
  document.getElementById('est-fallback').hidden = true
  panel.hidden = false
  go.hidden = false
  if (location.hash === '#estimate') panel.scrollIntoView({block:'start'})
})()
