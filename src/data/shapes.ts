// Shapes for Shape Detective: names and the facts children are asked about.
// (The drawings live with the game in src/games/space.tsx.)

export interface ShapeFacts {
  id: string
  name: string
  age: 3 | 4 | 5
  solid?: boolean
  /** answers to "Which shape ...?" questions */
  property?: string
}

export const SHAPE_FACTS: ShapeFacts[] = [
  { id: 'circle', name: 'circle', age: 3, property: 'has no corners at all' },
  { id: 'square', name: 'square', age: 3, property: 'has four sides that are all the same' },
  { id: 'triangle', name: 'triangle', age: 3, property: 'has three sides' },
  { id: 'star', name: 'star', age: 3 },
  { id: 'heart', name: 'heart', age: 3 },
  { id: 'rectangle', name: 'rectangle', age: 4, property: 'has two long sides and two short sides' },
  { id: 'oval', name: 'oval', age: 4 },
  { id: 'pentagon', name: 'pentagon', age: 5, property: 'has five sides' },
  { id: 'hexagon', name: 'hexagon', age: 5, property: 'has six sides' },
  { id: 'cube', name: 'cube', age: 5, solid: true },
  { id: 'sphere', name: 'sphere', age: 5, solid: true },
  { id: 'cylinder', name: 'cylinder', age: 5, solid: true },
  { id: 'cone', name: 'cone', age: 5, solid: true },
]
