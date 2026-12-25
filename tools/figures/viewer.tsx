// Entry of the review page that `page.ts` builds.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ReviewPage, type Item } from './ReviewPage'

const root = document.getElementById('root')
const data = document.getElementById('items')?.textContent
if (root && data) {
  createRoot(root).render(
    <StrictMode>
      <ReviewPage items={JSON.parse(data) as Item[]} />
    </StrictMode>,
  )
}
