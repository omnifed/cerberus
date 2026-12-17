#!/usr/bin/env node
import { main } from './cli'
import { lineWriter } from './output/stream'

const isTTY = Boolean(process.stdout.isTTY)
process.exitCode = await main(process.argv.slice(2), {
  cwd: process.cwd(),
  env: process.env,
  isTTY,
  stdout: lineWriter(process.stdout),
  stderr: lineWriter(process.stderr),
  terminal:
    isTTY && process.stdin.isTTY
      ? { stdin: process.stdin, stdout: process.stdout }
      : undefined,
})
