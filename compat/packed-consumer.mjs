// Run after yarn prepack. / 請先執行 yarn prepack。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ts from 'typescript'
import { startBuiltApp } from './helpers.ts'

const root = mkdtempSync(join(tmpdir(), 'security-pack-'))
const app = join(root, 'app')
const npm = (cwd, ...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: 'inherit' })
try {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  pkg.name = 'next-security-new'
  cpSync('dist', join(root, 'dist'), { recursive: true })
  writeFileSync(join(root, 'package.json'), JSON.stringify(pkg))
  npm(root, 'pack', '--ignore-scripts', '--silent')
  mkdirSync(app)
  writeFileSync(join(app, 'package.json'), JSON.stringify({
    private: true, type: 'module', scripts: { build: 'nuxt build' },
    dependencies: { nuxt: '4.7.1', vue: '^3.5.46', 'lru-cache': '5.1.1', [pkg.name]: `file:../${pkg.name}-${pkg.version}.tgz` }
  }))
  writeFileSync(join(app, 'nuxt.config.ts'), `export default defineNuxtConfig({ modules: ['${pkg.name}'], compatibilityDate: '2026-12-13' })`)
  writeFileSync(join(app, 'app.vue'), '<template><main>consumer-ready</main></template>')
  npm(app, 'install', '--ignore-scripts', '--no-audit', '--no-fund')
  npm(app, 'run', 'build')
  for (const file of ['nuxt-security', 'nuxt-security-nitro']) {
    const path = join(app, '.nuxt', 'types', file + '.d.ts')
    const imports = ts.preProcessFile(readFileSync(path, 'utf8')).importedFiles
    assert(imports.some(i => i.fileName === pkg.name))
    assert(ts.resolveModuleName(pkg.name, path, { moduleResolution: ts.ModuleResolutionKind.Bundler }, ts.sys).resolvedModule)
  }
  const server = await startBuiltApp(join(app, '.output/server/index.mjs'))
  try {
    const res = await fetch(server.url)
    assert.equal(res.status, 200, server.logs())
    assert.match(await res.text(), /consumer-ready/)
  } finally { server.close() }
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 4 })
}
