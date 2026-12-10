import { PROGRAMS, YEAR_LEVELS } from '../lib/programs'
import { Field, NativeSelect } from './ui'

// Program and year level selects, shared by the reapply form and My account.
// A saved program that is no longer in the list still shows as an option.
export default function ProgramYearFields({
  idPrefix,
  program,
  yearLevel,
  onProgram,
  onYearLevel,
}: {
  idPrefix: string
  program: string
  yearLevel: string
  onProgram: (value: string) => void
  onYearLevel: (value: string) => void
}) {
  const programs: string[] = (PROGRAMS as readonly string[]).includes(program) || !program ? [...PROGRAMS] : [program, ...PROGRAMS]
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Program" id={`${idPrefix}-program`}>
        {(props) => (
          <NativeSelect {...props} required value={program} onChange={(event) => onProgram(event.target.value)}>
            <option value="">Choose a program</option>
            {programs.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="Year level" id={`${idPrefix}-year`}>
        {(props) => (
          <NativeSelect {...props} required value={yearLevel} onChange={(event) => onYearLevel(event.target.value)}>
            <option value="">Choose a year level</option>
            {YEAR_LEVELS.map((level) => (
              <option key={level} value={level}>
                Year {level}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
    </div>
  )
}
