// The few parts of Node that these tools use. The project has no @types/node.
declare module 'node:child_process' {
  type Child = { kill(): boolean; once(event: 'exit', done: () => void): void }
  export function spawn(command: string, args: string[], options: { stdio: 'ignore' }): Child
}
declare module 'node:fs' {
  export function existsSync(path: string): boolean
  export function mkdirSync(path: string, options: { recursive: true }): void
  export function readFileSync(path: string, encoding: 'utf8' | 'base64'): string
  export function writeFileSync(path: string, data: string | Uint8Array): void
}
declare module 'node:path' {
  export function dirname(path: string): string
  export function join(...parts: string[]): string
  export function resolve(...parts: string[]): string
}
declare module 'node:process' {
  const process: { argv: string[]; exitCode?: number }
  export default process
}
