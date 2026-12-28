const TABS = [
  ['dashboard', 'Dashboard', 'Launch and see your week', ['Start or close Roblox from one button', 'Today’s playtime, weekly chart and recent sessions', 'Quick toggles for FastFlags, crosshair and loading screen']],
  ['playtime', 'Playtime', 'Know where the hours went', ['Weekly and 30 day charts you can click into', 'Your top experiences and session history', 'Optional cloud backup with a recovery code']],
  ['fastflags', 'FastFlags', 'Tune Roblox before it opens', ['Apply engine flags on every launch', 'Presets and a JSON editor', 'FPS unlock and basic graphics settings']],
  ['crosshair', 'Crosshair', 'Aim with your own cursor', ['Ready-made gallery that takes your color', 'Use your own PNG', 'Works with shift lock and the normal cursor']],
  ['loading', 'Loading Screen', 'A better wait', ['Orbit, pulse or minimal bar animations', 'Write your own message', 'Preview it before you play']],
  ['extras', 'Extras', 'Small things that help', ['Anti-AFK with your choice of key and interval', 'Can switch back to your previous window', 'Control what playtime history is kept']],
  ['appearance', 'Appearance', 'Make it yours', ['Dark, light, Tide and Waters themes', 'Accent colors including your own', 'Stars, constellations, rain and snow']],
  ['settings', 'Settings', 'Your install, your rules', ['Choose the channel and where Roblox lives', 'Automatic updates for Roblox and Asteria', 'Open roblox.com Play links and close to tray']],
]

const $ = (id) => document.getElementById(id)
const tabs = $('tabs')
const shot = $('shot')
const empty = $('empty')

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const src = (id) => `shots/${id}.png`
let turn = 0

function fade(el, from, duration) {
  if (!reduced()) el.animate([from, { opacity: 1, transform: 'none' }], { duration, easing: 'ease-out' })
}

// decode first so the old shot stays up until the new one can paint
async function swap(id, name) {
  const mine = ++turn
  const next = new Image()
  next.src = src(id)
  const ok = await next.decode().then(() => true, () => false)
  if (mine !== turn) return
  shot.parentElement.style.backgroundImage = ok && !shot.hidden ? `url("${shot.src}")` : ''
  shot.hidden = !ok
  empty.hidden = ok
  empty.lastElementChild.textContent = `${name} screenshot coming soon`
  if (!ok) return
  shot.src = next.src
  shot.alt = `${name} tab in Asteria`
  fade(shot, { opacity: 0 }, 350)
}

function show(i, focus) {
  const [id, name, title, points] = TABS[i]
  ;[...tabs.children].forEach((b, n) => {
    b.setAttribute('aria-selected', n === i)
    b.tabIndex = n === i ? 0 : -1
  })
  if (focus) tabs.children[i].focus()
  $('panel').setAttribute('aria-labelledby', `tab-${id}`)
  $('title').textContent = title
  $('points').replaceChildren(...points.map((text) => Object.assign(document.createElement('li'), { textContent: text })))
  for (const el of [$('title'), $('points')]) fade(el, { opacity: 0, transform: 'translateY(6px)' }, 300)
  swap(id, name)
}

TABS.forEach(([id, name], i) => {
  const b = Object.assign(document.createElement('button'), { id: `tab-${id}`, textContent: name, onclick: () => show(i) })
  b.setAttribute('role', 'tab')
  b.setAttribute('aria-controls', 'panel')
  b.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    show((i + step + TABS.length) % TABS.length, true)
  }
  tabs.append(b)
})
show(0)
addEventListener('load', () => TABS.forEach(([id]) => (new Image().src = src(id))))

// asset names carry the version so ask the api and keep the releases page as fallback
fetch('https://api.github.com/repos/ZyBye/asteria/releases/latest')
  .then((r) => (r.ok ? r.json() : Promise.reject()))
  .then((release) => {
    const exe = release.assets.find((a) => a.name.endsWith('-setup.exe'))
    if (!exe) return
    document.querySelectorAll('[data-download]').forEach((a) => (a.href = exe.browser_download_url))
    $('version').textContent = `Version ${release.tag_name.replace(/^v/, '')}, ${(exe.size / 1048576).toFixed(1)} MB installer`
  })
  .catch(() => {})
