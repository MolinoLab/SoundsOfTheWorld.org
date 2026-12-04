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
  /** Self-hosted file, e.g. `/audio/lalibela.mp3`. */
  audioUrl: string
  tags: string[]
  artworkUrl: string
  location: string
  nameEs?: string
  descriptionEs?: string
  locationEs?: string
  videoId?: string
  cardImage?: string
  /** Image-target folder name under `/ar-targets/`, when it differs from `slug`. */
  arTarget?: string
  permalink?: string
  /** Pin placed from the trip, because the village name did not geocode. */
  approx?: boolean
}

export interface SoundCatalog {
  sounds: Sound[]
}
