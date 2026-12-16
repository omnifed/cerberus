#!/usr/bin/env node
import { main } from './cli'
import { lineWriter } from './output/stream'

process.exitCode = await main(process.argv.slice(2), {
  cwd: process.cwd(),
  env: process.env,
  isTTY: Boolean(process.stdout.isTTY),
  stdout: lineWriter(process.stdout),
  stderr: lineWriter(process.stderr),
})
