export type Choices = Record<string, string[]>
export type Group = {
  id: string
  label: string
  options: string[]
  count: number
  min?: number
  extraPrices?: Record<string, number>
}

/** Tallas disponibles por camiseta (sku). */
const sizes: Record<string, string[]> = {
  'camiseta-negra': ['S', 'M', 'L', 'XL', 'XXL'],
  'camiseta-blanca-100': ['XS', 'S', 'M', 'L', 'XL'],
  'camiseta-azul': ['S', 'M', 'L', 'XL'],
  'camiseta-amarilla-jugador': ['S', 'M', 'L', 'XL', 'XXL'],
  'camiseta-dama-blanca': ['XS', 'S', 'M', 'L'],
  'camiseta-hombre-tricolor': ['S', 'M', 'L', 'XL', 'XXL'],
}

/** Otras variantes por producto (sku): tamaño o personaje. */
const bySize = { id: 'tamano', label: 'Tamaño', options: ['Pequeño', 'Mediano', 'Grande'] }
const variants: Record<string, Omit<Group, 'count'>> = {
  'bloques-construccion': bySize,
  'pistola-hidrogel': bySize,
  'squishy-antiestres': { ...bySize, options: ['Pequeño', 'Grande'] },
  'peluche-stitch': { id: 'personaje', label: 'Personaje', options: ['Stitch (azul)', 'Ángel (rosado)'] },
}

// `choices` queda para opciones que dependan de otra elección, como en la guía.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function groupsFor(sku: string, _choices: Choices = {}): Group[] {
  const talla = sizes[sku]
  if (talla) return [{ id: 'talla', label: 'Talla', options: talla, count: 1 }]
  const variant = variants[sku]
  if (variant) return [{ ...variant, count: 1 }]
  return []
}

export function cleanChoices(sku: string, source: unknown): Choices {
  if (!source || typeof source !== 'object') return {}
  const input = source as Record<string, unknown>
  return Object.fromEntries(
    groupsFor(sku, {}).map((group) => {
      const values = input[group.id]
      return [
        group.id,
        Array.isArray(values)
          ? [...new Set(values)]
              .filter((value) => group.options.includes(value))
              .slice(0, group.count)
          : [],
      ]
    }),
  )
}

export const validChoices = (groups: Group[], choices: Choices) =>
  groups.every((group) => {
    const values = choices[group.id] ?? []
    return (
      values.length >= (group.min ?? group.count) &&
      values.length <= group.count &&
      new Set(values).size === values.length &&
      values.every((value) => group.options.includes(value))
    )
  })

export const isCustomizable = (sku: string) => groupsFor(sku, {}).length > 0

export const extraPrice = (group: Group, option: string) =>
  group.extraPrices?.[option] ?? 0

export const unitPrice = (
  product: { photo: string; price: number },
  choices: Choices,
) =>
  groupsFor(product.photo, choices).reduce(
    (total, group) =>
      total +
      (choices[group.id] ?? []).reduce(
        (sum, value) => sum + extraPrice(group, value),
        0,
      ),
    product.price,
  )

export const selectedOptions = (sku: string, choices: Choices) =>
  groupsFor(sku, choices).flatMap((group) =>
    (choices[group.id] ?? []).map((option) => ({
      label: group.label,
      option,
      cost: extraPrice(group, option),
    })),
  )
