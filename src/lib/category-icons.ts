import { BackpackIcon, BookOpenIcon, CalculatorIcon, CpuIcon, RulerIcon, TagIcon, type Icon } from '@phosphor-icons/react'


// An icon per category, picked by name so a new category still gets the tag.
export function categoryIcon(name: string): Icon {
  const key = name.toLowerCase()
  if (key.includes('calculator')) return CalculatorIcon
  if (key.includes('draft')) return RulerIcon
  if (key.includes('book')) return BookOpenIcon
  if (key.includes('kit')) return CpuIcon
  if (key.includes('suppl')) return BackpackIcon
  return TagIcon
}

