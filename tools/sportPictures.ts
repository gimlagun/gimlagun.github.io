// Draws the pictures at the top of the sport pages, in public/pictures: the character doing the sport.
// Run it again when the character or its colors change, and commit what it writes.
//   npx vite-node tools/sportPictures.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import * as road from './sportPictures/running'
import * as ski from './sportPictures/skiing'
import * as court from './sportPictures/tennis'

mkdirSync('public/pictures', { recursive: true })
// Three decimals are less than a pixel, also for the parts that are drawn in metres.
const save = (name: string, svg: string) =>
  writeFileSync(
    `public/pictures/${name}.svg`,
    svg.replace(/\d+\.\d{4,}/g, (n) => String(Number(Number(n).toFixed(3)))),
  )
save('skiing', ski.skiing(ski.light))
save('skiing-dark', ski.skiing(ski.dark))
save('tennis', court.tennis(court.light))
save('tennis-dark', court.tennis(court.dark))
save('running', road.running(road.light))
save('running-dark', road.running(road.dark))
