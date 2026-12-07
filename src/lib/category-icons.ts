import { BackpackIcon, BookOpenIcon, CalculatorIcon, CpuIcon, PencilRulerIcon, TagIcon, type LucideIcon } from 'lucide-react'

// An icon per category, picked by name so a new category still gets the tag.
export function categoryIcon(name: string): LucideIcon {
  const key = name.toLowerCase()
  if (key.includes('calculator')) return CalculatorIcon
  if (key.includes('draft')) return PencilRulerIcon
  if (key.includes('book')) return BookOpenIcon
  if (key.includes('kit')) return CpuIcon
  if (key.includes('suppl')) return BackpackIcon
  return TagIcon
}

