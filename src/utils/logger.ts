import fs from 'fs'
import path from 'path'

const logDir = path.resolve("logs");
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);

const logFile = path.join(
  logDir,
  `${new Date().toISOString().split("T")[0]}.log`
);

export const logger = {
  info: (...args: any[]) => {
    const msg = `[INFO] ${new Date().toISOString()} ${args.join(' ')}`
    console.log(msg)
    fs.appendFileSync(logFile, msg + '\n')
  },
  warn: (...args: any[]) => {
    const msg = `[WARN] ${new Date().toISOString()} ${args.join(' ')}`
    console.warn(msg)
    fs.appendFileSync(logFile, msg + '\n')
  },
  error: (...args: any[]) => {
    const msg = `[ERROR] ${new Date().toISOString()} ${args.join(' ')}`
    console.error(msg)
    fs.appendFileSync(logFile, msg + '\n')
  },
}
