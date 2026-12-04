export const CATEGORY_IDS = [
  "soundscapes",
  "street-music",
  "nature",
  "people-praying",
  "poems",
] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

export interface Sound {
  id: string
  slug: string
  name: string
  description: string
  date: string
  lat: number
  lng: number
  category: CategoryId
  audioId: number
  tags: string[]
  artworkUrl: string
  location: string
  videoId?: string
  cardImage?: string
  permalink?: string
  /** Pin placed from the trip, because the village name did not geocode. */
  approx?: boolean
}

export interface SoundCatalog {
  sounds: Sound[]
}
