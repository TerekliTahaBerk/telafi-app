import Matter from 'matter-js'

/**
 * "Yanlışlarına bir daha dönüp bakmadın" sahnesindeki halkalar: her biri işaretlenip geçilmiş bir soru.
 * Düşme ve yığılma fizik motoruyla bir kez hesaplanır, sahne kare numarasına göre okur. Sonuç her çizimde aynıdır.
 */
export const BASLA = 3.05
export const TOPLAN = 6.02
const FPS = 60
const ADET = 59

export type Halka = { no: number; r: number; dogus: number; yol: { x: number; y: number; a: number }[]; carpma: number; hiz: number }

// Hep aynı diziyi veren küçük rastgele üretici.
const uretec = (tohum: number) => () => {
  tohum = (tohum * 1664525 + 1013904223) % 4294967296
  return tohum / 4294967296
}

/** İlk halka, sayfadaki 7. sorunun numarasının çevresindeki halkadır. */
export const ILK = { x: 108, y: 899, r: 56 }

let bellek: Halka[] | null = null

export const halkalar = (): Halka[] => {
  if (bellek) return bellek
  const r = uretec(77)
  const motor = Matter.Engine.create({ positionIterations: 10, velocityIterations: 8 })
  motor.gravity.scale = 0.0042
  const duvar = (x: number, y: number, w: number, h: number) =>
    Matter.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6, restitution: 0.2 })
  Matter.Composite.add(motor.world, [
    duvar(540, 2010, 2400, 200),
    duvar(-100, 0, 200, 6000),
    duvar(1180, 0, 200, 6000),
  ])
  const hepsi: Halka[] = []
  const govdeler: { g: any; h: Halka; ekli: boolean }[] = []
  const numaralar = Array.from({ length: 40 }, (_, i) => i + 1).filter((n) => n !== 7)
  for (let i = 0; i < ADET; i++) {
    const cap = i === 0 ? ILK.r : 50 + r() * 44
    const x = i === 0 ? ILK.x : 90 + r() * 900
    const y = i === 0 ? ILK.y : -120 - r() * 160
    // Önce tek tük, sonra sağanak.
    const dogus = i === 0 ? BASLA : BASLA + 0.12 + 2.2 * Math.pow(i / ADET, 0.72)
    const g = Matter.Bodies.circle(x, y, cap, { restitution: 0.34, friction: 0.35, frictionAir: 0.004, density: 0.001 })
    Matter.Body.setVelocity(g, { x: (r() - 0.5) * 5, y: i === 0 ? -9 : 14 })
    Matter.Body.setAngularVelocity(g, (r() - 0.5) * 0.12)
    const h: Halka = {
      no: i === 0 ? 7 : numaralar[Math.floor(r() * numaralar.length)],
      r: cap, dogus, yol: [], carpma: -1, hiz: 0,
    }
    hepsi.push(h)
    govdeler.push({ g, h, ekli: false })
  }
  let an = BASLA
  Matter.Events.on(motor, 'collisionStart', (olay: any) => {
    for (const cift of olay.pairs) {
      for (const g of [cift.bodyA, cift.bodyB]) {
        const k = govdeler.find((b) => b.g === g)
        if (k && k.h.carpma < 0) {
          k.h.carpma = an
          k.h.hiz = Math.hypot(g.velocity.x, g.velocity.y)
        }
      }
    }
  })
  const son = Math.ceil((TOPLAN - BASLA) * FPS) + 2
  for (let k = 0; k < son; k++) {
    an = BASLA + k / FPS
    for (const b of govdeler) {
      if (!b.ekli && b.h.dogus <= an) {
        Matter.Composite.add(motor.world, b.g)
        b.ekli = true
      }
    }
    for (const b of govdeler) b.h.yol.push({ x: b.g.position.x, y: b.g.position.y, a: b.g.angle })
    Matter.Engine.update(motor, 1000 / FPS / 2)
    Matter.Engine.update(motor, 1000 / FPS / 2)
  }
  bellek = hepsi
  return hepsi
}
