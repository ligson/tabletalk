import { ref } from 'vue'
export interface Filters {
  query: string
  filter: string
}
export function useFilters(initial: Filters) {
  const query = ref(initial.query),
    filter = ref(initial.filter)
  const match = (s: string) =>
    s.toLowerCase().includes(query.value.trim().toLowerCase())
  return { query, filter, match }
}
