import { wordmark, brandMark } from './branding'
import { cabinBuild } from './interior'
import type { Project } from './storage'
import {
  controls,
  normalized,
  targetFor,
  type Translate,
  type Build,
  selections,
  partName,
} from './options'
import { picture, canvas, save } from './images'

export function snapshot(draft: Build): Build {
  const { mods, parts, style, inspiration, refinements } = draft
  return { mods, parts, style, inspiration, refinements }
}
export function replay(p: Project, index: number, extra?: Build) {
  const stack: Build[] = []
  if (extra) stack.push(extra)
  let gap = false
  while (index > 0) {
    const v = p.versions[index]
    if (!v) break
    if (v.recipe && cabinBuild(v.recipe) === !!p.interior) stack.push(v.recipe)
    else gap = true
    if (v.sourceIndex === undefined || v.sourceIndex >= index) break
    index = v.sourceIndex
  }
  let build: Build = { mods: {}, parts: [] }
  for (const step of stack.reverse()) {
    const mods = { ...build.mods }
    let parts = build.parts
    let inspiration = step.inspiration ?? build.inspiration
    if (step.inspiration) {
      const chosen = step.inspiration.features
      if (chosen.includes(5)) {
        for (const k of Object.keys(mods)) delete mods[+k]
        parts = []
      }
      for (const k of chosen) delete mods[k]
      if (build.inspiration) gap = true
    }
    const options = normalized(step.mods)
    for (const key of Object.keys(options)) {
      const k = +key
      mods[k] = options[k]
      parts = parts.filter(
        (p) =>
          p.target !== targetFor[k] &&
          !(k === 2 && p.target === 1) &&
          !((k === 0 || k === 1) && p.target === 13) &&
          !(k === 3 && p.target >= 2 && p.target <= 6),
      )
      if (inspiration?.features.includes(k)) {
        const features = inspiration.features.filter((x) => x !== k)
        inspiration = features.length ? { ...inspiration, features } : undefined
      }
    }
    for (const part of step.parts) {
      if (part.target === 13) {
        delete mods[0]
        delete mods[1]
      }
      if (part.target === 1) delete mods[2]
      for (const key in targetFor) if (targetFor[key] === part.target) delete mods[+key]
      parts = [...parts.filter((p) => !part.target || p.target !== part.target), part]
    }
    const max = inspiration ? 2 : 3
    if (parts.length > max) gap = true
    const text = [build.refinements, step.refinements].filter(Boolean).join(' ')
    if (text.length > 360) gap = true
    build = {
      mods,
      parts: parts.slice(-max),
      inspiration,
      style: step.style,
      refinements: text.slice(-360) || undefined,
    }
  }
  return { build, gap }
}

export type Workshop = { name: string; contact: string; logo: string }
export async function sheet(p: Project, index: number, t: Translate) {
  save(await sheetImage(p, index, t), 'OpenCarMods-' + index + '.png')
}
export async function sheetImage(p: Project, index: number, t: Translate, workshop?: Workshop) {
  const v = p.versions[index]
  const img = await picture(v.image)
  const { build } = replay(p, index)
  const labels = controls(t)
  const lines = selections(build, t)
    .filter((x) => x.index !== 7)
    .map((x) => (x.index === 8 ? 'Inspiration' : labels[x.index].name) + '   ·   ' + x.description)
    .concat(build.parts.map((x) => partName(x, t)))
  const rowCount = Math.max(1, lines.length)
  const c = canvas(1400, 1090 + rowCount * 64),
    g = c.getContext('2d')!
  g.fillStyle = '#111317'
  g.fillRect(0, 0, c.width, c.height)
  function text(s: string, y: number, size: number, color = '#f7f7f8', x = 64, max = 1270) {
    g.font = '600 ' + size + 'px Arial'
    g.fillStyle = color
    g.fillText(s, x, y, max)
  }
  if (!workshop) wordmark(g, await brandMark(), 62, 65, 34)
  else {
    let x = 64
    if (workshop.logo) {
      const logo = await picture(workshop.logo)
      const ratio = Math.min(196 / logo.width, 76 / logo.height)
      g.drawImage(logo, x, 65 - (logo.height * ratio) / 2, logo.width * ratio, logo.height * ratio)
      x += logo.width * ratio + 22
    }
    text(workshop.name, 76, 34, '#fff', x, 940 - x)
  }
  g.textAlign = 'right'
  text(t('BUILD SHEET', 'FICHE DE PRÉPARATION'), 74, 22, '#ff8551', 1336)
  g.textAlign = 'left'
  text(p.title, 152, 56)
  text(
    [v.name, p.vehicle?.generation, p.vehicle?.trim, p.vehicle?.year].filter(Boolean).join('   ·   '),
    209,
    30,
    '#c7c9cd',
  )
  if (workshop !== undefined) {
    const original = await picture(p.versions[0].image)
    const scale = Math.min(
      624 / Math.max(original.width, img.width),
      600 / Math.max(original.height, img.height),
    )
    ;[original, img].forEach((photo, i) => {
      const x = 64 + i * 648
      const w = photo.width * scale,
        h = photo.height * scale
      g.drawImage(photo, x + (624 - w) / 2, 247 + (600 - h) / 2, w, h)
      text(
        i ? t('AFTER · AI CONCEPT', 'APRÈS · SIMULATION IA') : t('BEFORE', 'AVANT'),
        893,
        22,
        '#c7c9cd',
        x,
      )
    })
  } else {
    const scale = Math.min(1272 / img.width, 665 / img.height)
    g.drawImage(
      img,
      (1400 - img.width * scale) / 2,
      247 + (665 - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    )
  }
  text(t('SAVED SETTINGS', 'RÉGLAGES ENREGISTRÉS'), 972, 22, '#ff8551')
  ;(lines.length ? lines : [v.name]).forEach((line, i) => {
    const y = 1025 + i * 64
    text(String(i + 1).padStart(2, '0'), y, 22, '#858993')
    text(line, y, 28, '#fafafa', 132, 1190)
  })
  text(
    t(
      'Visual concept only. Check fitment separately.',
      'Simulation visuelle. Compatibilité à vérifier séparément.',
    ),
    c.height - 48,
    20,
    '#a1a5ac',
    64,
    740,
  )
  g.textAlign = 'right'
  text(workshop ? workshop.contact : location.host || 'OpenCarMods', c.height - 48, 22, '#e1e4eb', 1336, 490)
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
  if (!blob) throw Error()
  return blob
}
