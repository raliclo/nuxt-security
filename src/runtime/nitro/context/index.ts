import type { NuxtSecurityRouteRules } from "~/src/types/module"
import { createRouter, toRouteMatcher } from "radix3"
import { extensionHeaders } from '../../../utils/extensions'
import type { H3Event } from "h3"
import { defuReplaceArray } from '../../../utils/merge'

// This is the global singleton that holds all of the application security rules
const nitroAppSecurityOptions: Record<string, NuxtSecurityRouteRules> = {}

/**
 * Returns all the security rules of the Nitro application
 */
export function getAppSecurityOptions() {
  return nitroAppSecurityOptions
}

/**
 * Returns the security rules applicable to a specific request
 */
export function resolveSecurityRules(event: H3Event): NuxtSecurityRouteRules {
  if (!event.context.security) {
    event.context.security = {}
  }
  if (!event.context.security.rules) {
    const router = createRouter<NuxtSecurityRouteRules>({ routes: structuredClone({ ...nitroAppSecurityOptions, '/**': event.context.security.globalRules || nitroAppSecurityOptions['/**'] }) })
    const matcher = toRouteMatcher(router)
    const eventPathNoQuery = event.path.split('?')[0]
    const matches = eventPathNoQuery ? matcher.matchAll(eventPathNoQuery) : []
    const extension = extensionHeaders(eventPathNoQuery || '/', nitroAppSecurityOptions['/**']?.byFileExtension)
    const ordered = matches.reverse()
    // The global rule is last; extension defaults precede it, while explicit routes win. / 明確路由優先於副檔名及全域。
    const globals = ordered.pop()
    const rules: NuxtSecurityRouteRules = defuReplaceArray({}, ...ordered, extension ? { headers: extension } : {}, globals)
    event.context.security.rules = rules
  }
  return event.context.security.rules
}

/**
 * Returns the security route that was matched for a specific request
 */
export function resolveSecurityRoute(event: H3Event) {
  if (!event.context.security) {
    event.context.security = {}
  }
  if (!event.context.security.route) {
    const routeNames = Object.fromEntries(Object.entries(nitroAppSecurityOptions).map(([name]) => [name, { name }]))
    const router = createRouter<{ name: string }>({ routes: routeNames})
    const eventPathNoQuery = event.path.split('?')[0]
    // Use the same precedence for rules and counters. / 計數器沿用規則匹配順序。
    const route = eventPathNoQuery ? toRouteMatcher(router).matchAll(eventPathNoQuery).at(-1)?.name ?? '' : ''
    event.context.security.route = route
  }
  return event.context.security.route
}
