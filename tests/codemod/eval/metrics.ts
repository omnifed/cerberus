/** What an agent run cost, read from Claude Code's `stream-json` output. */

export interface AgentMetrics {
  /** As Claude Code reports it; `null` when the output has no result line. */
  costUsd: number | null
  /** Wall-clock time. */
  durationMs: number
  /** Model requests in the main conversation. */
  requests: number
  /** Tokens of every request together. */
  tokens: {
    input: number
    cacheRead: number
    cacheWrite: number
    output: number
  }
  /** The most tokens one request read. */
  largestContext: number
  /** The agent's last message. */
  result: string | null
}

interface Usage {
  input_tokens?: number
  cache_read_input_tokens?: number
  cache_creation_input_tokens?: number
  output_tokens?: number
}

export function readMetrics(output: string, durationMs: number): AgentMetrics {
  /** The last usage of each request: a request streams several messages. */
  const requests = new Map<string, Usage>()
  let costUsd: number | null = null
  let result: string | null = null
  let total: Usage | undefined
  for (const line of output.split('\n')) {
    if (!line.startsWith('{')) continue
    let event
    try {
      event = JSON.parse(line)
    } catch {
      continue
    }
    if (event.type === 'assistant' && event.message?.usage) {
      requests.set(event.message.id, event.message.usage)
    }
    if (event.type === 'result') {
      costUsd = event.total_cost_usd ?? null
      result = event.result ?? null
      total = event.usage
    }
  }
  const usages = [...requests.values()]
  const context = (usage: Usage) =>
    (usage.input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0) +
    (usage.cache_creation_input_tokens ?? 0)
  const sum = (key: keyof Usage) =>
    total?.[key] ?? usages.reduce((all, usage) => all + (usage[key] ?? 0), 0)
  return {
    costUsd,
    durationMs,
    requests: usages.length,
    tokens: {
      input: sum('input_tokens'),
      cacheRead: sum('cache_read_input_tokens'),
      cacheWrite: sum('cache_creation_input_tokens'),
      output: sum('output_tokens'),
    },
    largestContext: Math.max(0, ...usages.map(context)),
    result,
  }
}
