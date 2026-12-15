// @vitest-environment node
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Read the file from disk. The app runs in a browser, so this checks the file the browser loads.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

// The same policy as the bill splitter's, so the two apps are held to one rule.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"

describe('index.html', () => {
  it('contains the strict CSP', () => {
    // Read the attribute value, so the test does not depend on how the tag is wrapped.
    const meta = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"\s*\/?>/.exec(
      html,
    )
    expect(meta?.[1]).toBe(CSP)
  })

  it('puts the CSP in the head', () => {
    const tag = html.indexOf('Content-Security-Policy')
    expect(tag).toBeGreaterThan(-1)
    expect(tag).toBeLessThan(html.indexOf('</head>'))
  })

  it('contains a noscript message', () => {
    expect(html).toContain(
      '<noscript>This form needs JavaScript. Turn JavaScript on to continue.</noscript>',
    )
  })
})
