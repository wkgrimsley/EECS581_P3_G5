import type { TopicId } from '../types'

// Daily Fortune is an optional opening ritual; preserve every other topic's order.
export function fortuneFirst(order: TopicId[]): TopicId[] {
  return order.includes('fortune') ? ['fortune', ...order.filter((id) => id !== 'fortune')] : [...order]
}
