const query = new URLSearchParams(location.search)
const slider = document.querySelector('input')
const photo = document.querySelector('.photo')
const statusText = document.querySelector('[role=status]')
const buttons = [...document.querySelectorAll('button[data-angle]')]
const source = query.get('from')
const channel = ['producthunt', 'github', 'press', 'share', 'directory', 'creator'].includes(source)
  ? source
  : 'direct'
const counted = new Set()

function count(action) {
  if (
    location.origin !== 'https://opencarmods.fly.dev' ||
    navigator.doNotTrack === '1' ||
    navigator.globalPrivacyControl ||
    counted.has(action)
  )
    return
  counted.add(action)
  fetch('/api/demo/' + channel + '/' + action, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {})
}

function showAngle(selected) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(selected === button))
  for (const id of ['before', 'after'])
    document.getElementById(id).src = '/demo/' + selected.dataset.angle + '-' + id + '.jpg'
  statusText.textContent = ''
}
function slide() {
  photo.style.setProperty('--split', slider.value + '%')
  slider.setAttribute('aria-valuetext', slider.value + '% original')
  statusText.textContent = ''
}
showAngle(buttons.find((b) => b.dataset.angle === query.get('angle')) || buttons[0])
if (/^\d{1,3}$/.test(query.get('split'))) slider.value = query.get('split')
slide()
for (const button of buttons)
  button.onclick = () => {
    showAngle(button)
    count('compare')
  }
slider.oninput = () => {
  slide()
  count('compare')
}
for (const id of ['source', 'studio'])
  document.getElementById(id).addEventListener('click', () => count(id))
document.getElementById('share').onclick = async () => {
  const url = new URL('/try/', location.origin)
  url.searchParams.set(
    'angle',
    buttons.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.angle,
  )
  url.searchParams.set('split', slider.value)
  url.searchParams.set('from', 'share')
  try {
    if (navigator.share) await navigator.share({ title: document.title, url: url.href })
    else {
      await navigator.clipboard.writeText(url.href)
      statusText.textContent = 'Comparison link copied'
    }
    count('share')
  } catch (e) {
    if (e.name !== 'AbortError') statusText.textContent = url.href
  }
}
if (document.visibilityState === 'visible') count('open')
else
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) count('open')
  })
