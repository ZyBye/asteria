const sky = document.getElementById('stars')
const ctx = sky.getContext('2d')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const colors = ['#ffffff', '#cfe4ff', '#93d8f5', '#ffe6c7']
let stars = []
let meteor = null
let next = 2500

function paint(now) {
  ctx.clearRect(0, 0, innerWidth, innerHeight)
  for (const s of stars) {
    ctx.globalAlpha = s.a * (calm.matches ? 1 : 0.7 + 0.3 * Math.sin(now * s.speed + s.phase))
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
    if (s.r > 1.5) {
      ctx.globalAlpha *= 0.35
      ctx.fillRect(s.x - s.r * 4, s.y - 0.5, s.r * 8, 1)
      ctx.fillRect(s.x - 0.5, s.y - s.r * 4, 1, s.r * 8)
    }
  }
  ctx.globalAlpha = 1
}

function streak(now) {
  if (!meteor && now > next) meteor = { x: innerWidth * (0.3 + Math.random() * 0.7), y: Math.random() * innerHeight * 0.4, start: now }
  if (!meteor) return
  const t = (now - meteor.start) / 2400
  if (t >= 1) {
    meteor = null
    next = now + 4000 + Math.random() * 6000
    return
  }
  const x = meteor.x - t * innerWidth * 0.6
  const y = meteor.y + t * innerWidth * 0.27
  const tail = ctx.createLinearGradient(x, y, x + 220, y - 99)
  tail.addColorStop(0, `rgba(220,240,255,${Math.min(1, t * 8, (1 - t) * 3)})`)
  tail.addColorStop(1, 'rgba(147,216,245,0)')
  ctx.strokeStyle = tail
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + 220, y - 99)
  ctx.stroke()
}

function resize() {
  const scale = Math.min(devicePixelRatio, 2)
  sky.width = innerWidth * scale
  sky.height = innerHeight * scale
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  stars = Array.from({ length: Math.round((innerWidth * innerHeight) / 3500) }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    r: Math.random() < 0.025 ? 1.6 + Math.random() * 0.5 : 0.4 + Math.random() * 0.8,
    a: 0.3 + Math.random() * 0.6,
    speed: 0.0008 + Math.random() * 0.002,
    phase: Math.random() * 7,
    color: colors[(Math.random() * colors.length) | 0],
  }))
  paint(0)
}

function frame(now) {
  requestAnimationFrame(frame)
  if (calm.matches) return
  paint(now)
  streak(now)
}

addEventListener('resize', resize)
resize()
requestAnimationFrame(frame)
