import { expect, it, vi } from 'vitest'
import plugin from '../src/runtime/nitro/plugins/90-prerenderedHeaders'

const state = vi.hoisted(() => ({ response: vi.fn() }))
const name = 'content-security-policy'
const saved = "script-src 'sha256-abc'"
vi.mock('#nuxt-security/server', () => ({
  defineNitroPlugin: (fn: unknown) => fn,
  useStorage: () => ({ getItem: async () => ({ '/static': { [name]: saved } }) }),
  onResponse: (_app: unknown, fn: typeof state.response) => { state.response = fn }
}))

it('restores SSG hashes only when the current response and rules allow it', async () => {
  await plugin({} as never)
  function render(headers: Headers, policy: object | false) {
    const rules = { enabled: true, ssg: { nitroHeaders: true }, headers: policy }
    state.response({ path: '/static', context: { security: { rules } } }, headers)
    return headers.get(name)
  }
  expect(render(new Headers(), {})).toBe(saved)
  expect(render(new Headers({ [name]: "script-src 'none'" }), {})).toBe("script-src 'none'")
  expect(render(new Headers(), false)).toBeNull()
  expect(render(new Headers(), { contentSecurityPolicy: false })).toBeNull()
})
