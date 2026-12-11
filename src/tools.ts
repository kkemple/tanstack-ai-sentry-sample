
// src/tools.ts
import { toolDefinition } from '@tanstack/ai'
import { z } from 'zod'

export const getProducts = toolDefinition({
  name: 'getProducts',
  description: 'Search the sample product catalog.',
  inputSchema: z.object({ query: z.string() }),
}).server(async ({ query }) => {
  await new Promise((resolve) => setTimeout(resolve, Number(process.env.SLOW_TOOL_MS ?? 0)))
  if (process.env.FAIL_TOOL === '1') throw new Error('Demo inventory service timeout')
  const products = [
    { id: 'mug-1', name: 'Coffee mug', price: 12 },
    { id: 'bottle-1', name: 'Water bottle', price: 20 },
  ]
  return products.filter((product) => product.name.toLowerCase().includes(query.toLowerCase()))
})
