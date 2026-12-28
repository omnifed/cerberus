import { registryFor } from './registry.mjs'

export function duration(ms) {
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const rest = seconds % 60
  return `${Math.floor(seconds / 60)}m${rest ? ` ${rest}s` : ''}`
}

const attemptsText = (count) => `${count} ${count === 1 ? 'check' : 'checks'}`

function recovery(runId) {
  const command = runId ? ` (gh run rerun ${runId} --failed)` : ''
  return (
    'To recover, rerun only the failed job: open this run, then "Re-run jobs" > ' +
    `"Re-run failed jobs"${command}. The jobs that wait for it, such as the ` +
    "release tag, run after it. Don't start the whole workflow again."
  )
}

/** What to tell the person who reads the job, for the log and the annotation. */
export function describeResult({
  registry,
  name,
  version,
  result,
  publishFailed = false,
  runId = '',
}) {
  const { command, host, url } = registryFor(registry)
  const id = `${name}@${version}`
  const checked = `${attemptsText(result.attempts)} of ${url(name, version)} in ${duration(result.elapsedMs)}`

  if (result.status === 'published') {
    if (!publishFailed) {
      return {
        level: 'info',
        title: `${id} is on ${host}`,
        message: `Found with ${checked}.`,
      }
    }
    const cause =
      registry === 'jsr'
        ? 'Usually this is the known provenance error, which comes after the upload'
        : 'Usually the version was already there, as in a rerun'
    return {
      level: 'warning',
      title: `${id} is on ${host}, although its publish step failed`,
      message: `${cause}. The release can go on, but read the "${command}" output above. Found with ${checked}.`,
    }
  }

  if (result.status === 'absent') {
    const cause = publishFailed
      ? `The publish step ("${command}") failed, and its output above has the reason.`
      : `"${command}" reported no error, so the registry may be slow to show the version.`
    return {
      level: 'error',
      title: `${id} is not on ${host}`,
      message: `${cause} Still missing after ${checked}. ${recovery(runId)}`,
    }
  }

  return {
    level: 'error',
    title: `Couldn't check whether ${id} is on ${host}`,
    message:
      `The registry didn't give a clear answer. The last one was: ${result.detail}. ` +
      `Tried ${checked}. The version may be published, so once ${host} responds, rerun: ` +
      `a version that is already there passes. ${recovery(runId)}`,
  }
}

// https://docs.github.com/actions/reference/workflow-commands-for-github-actions
const escapeData = (text) =>
  text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
const escapeProperty = (text) =>
  escapeData(text).replaceAll(':', '%3A').replaceAll(',', '%2C')

export function annotation({ level, title, message }) {
  return `::${level} title=${escapeProperty(title)}::${escapeData(message)}`
}
