/** One choice in a radio group, checkbox group or select. */
export interface Option {
  value: string
  label: string
}

// The choices the form offers. The Preferences step shows them, and the Review step shows
// the labels for the values the user picked, so both read from here.

export const CONTACT_OPTIONS: Option[] = [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'post', label: 'Post' },
]

export const INTEREST_OPTIONS: Option[] = [
  { value: 'design', label: 'Design' },
  { value: 'development', label: 'Development' },
  { value: 'marketing', label: 'Marketing' },
]

export const TOOL_OPTIONS: Option[] = [
  { value: 'figma', label: 'Figma' },
  { value: 'vscode', label: 'VS Code' },
  { value: 'github', label: 'GitHub' },
]

export const LANGUAGE_OPTIONS: Option[] = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'es', label: 'Spanish' },
]

/** The label for a value, or an empty string when the value is not an option. */
export function labelFor(options: readonly Option[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? ''
}

/** The labels for several values, joined with commas, or "None" when there are none. */
export function listOf(options: readonly Option[], values: readonly string[]): string {
  if (values.length === 0) return 'None'
  return values.map((value) => labelFor(options, value)).join(', ')
}

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

/** The budget in US dollars with no cents, such as $250. */
export function formatBudget(value: number): string {
  return CURRENCY.format(value)
}
