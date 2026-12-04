import type { CategoryId } from "./types"

export interface Category {
  id: CategoryId
  label: string
  color: string
  blurb: string
}

export const CATEGORIES: Category[] = [
  {
    id: "soundscapes",
    label: "Soundscapes",
    color: "#30979b",
    blurb:
      "Towns and cities, markets and kitchens. Places heard from the inside.",
  },
  {
    id: "street-music",
    label: "Street music",
    color: "#f6b100",
    blurb: "Musicians giving their art away on streets, parks and squares.",
  },
  {
    id: "nature",
    label: "Nature",
    color: "#66a513",
    blurb: "Elements, plants and animals, without a human hand in the mix.",
  },
  {
    id: "people-praying",
    label: "People praying",
    color: "#e90000",
    blurb: "Voices gathered in prayer, in churches and during holy nights.",
  },
  {
    id: "poems",
    label: "Poems",
    color: "#7e50a6",
    blurb: "Spoken poems, tied to the place they were recorded.",
  },
]

export function categoryById(id: CategoryId): Category {
  const found = CATEGORIES.find((category) => category.id === id)
  if (!found) throw new Error(`Unknown category ${id}`)
  return found
}
