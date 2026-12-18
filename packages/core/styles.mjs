import { z } from 'zod'
import { productSchema } from './parts.mjs'
const optionCounts = [6, 6, 6, 6, 4, 6, 6, 0, 0, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3]
const settings = z
  .object({
    option: z.number().int().nonnegative().optional(),
    hex: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    amount: z.number().int().min(0).max(130).optional(),
    camber: z.number().min(-15).max(15).optional(),
  })
  .strict()
const mods = z
  .record(z.string().regex(/^(?:[0-6]|9|1[0-8])$/), settings)
  .refine((m) =>
    Object.entries(m).every(
      ([k, v]) =>
        Object.keys(v).length > 0 &&
        (+k < 9 || v.option !== undefined) &&
        (+k < 15 || v.hex === undefined) &&
        (v.option === undefined || v.option < optionCounts[+k]) &&
        (v.amount === undefined || k === '4' || (k === '2' && v.amount >= 10 && v.amount <= 32)) &&
        (v.camber === undefined || k === '4'),
    ),
  )
const refinements = z.string().max(360).optional()
const raster = z
  .string()
  .max(8000000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/)
export const preset = z
  .object({
    name: z.string().trim().min(1).max(48),
    mods: mods.refine((m) => Object.keys(m).length > 0),
    refinements,
    author: z.string().trim().max(48).optional(),
    art: z.number().int().min(0).max(8).optional(),
    thumbnail: raster.max(250000).optional(),
  })
  .strict()
export const pack = z
  .object({ format: z.literal('opencarmods.styles.v1'), styles: z.array(preset).min(1).max(24) })
  .strict()
export const recipe = z
  .object({
    mods,
    refinements,
    style: z.string().max(48).optional(),
    parts: z
      .array(
        z.object({
          image: raster.optional(),
          target: z.number().int().min(0).max(13),
          product: productSchema.optional(),
        }),
      )
      .max(3),
    inspiration: z
      .object({ image: raster, features: z.array(z.number().int().min(0).max(5)).min(1).max(6) })
      .optional(),
  })
  .refine((v) => !v.inspiration || v.parts.length <= 2)
