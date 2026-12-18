const { readFileSync } = require('node:fs')

// https://github.com/oxc-project/oxc/issues/30164
function needsPortableBuild() {
  if (process.platform !== 'linux' || process.arch !== 'x64') return false
  try {
    const flags = readFileSync('/proc/cpuinfo', 'utf8')
      .match(/^flags\s*:\s*(.*)$/m)?.[1]
      .split(/\s+/)
    return !flags?.includes('avx2') || !flags.includes('bmi2')
  } catch {
    // A sandbox may not expose CPU flags. Avoid loading an unsupported binary.
    return true
  }
}

const [tool] = process.argv.splice(2, 1)
const portable = needsPortableBuild()
if (tool === 'knip') {
  if (portable) process.env.NAPI_RS_FORCE_WASI = 'true'
  import('../node_modules/knip/bin/knip.js')
} else if (tool === 'oxlint') {
  if (portable) {
    console.warn('Using Oxlint 1.94.0 for CPU compatibility')
    import('../node_modules/oxlint-compat/bin/oxlint')
  } else {
    import('../node_modules/oxlint/bin/oxlint')
  }
} else {
  throw new Error('Expected oxlint or knip')
}
