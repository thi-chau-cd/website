import type { Metadata } from 'next'
import { Clip } from '@/components/Clip'

export const metadata: Metadata = {
  title: 'Thi Chau, jumping into 2027',
  description: 'A short 3D clip: Thi jumps from year to year, and only just makes it to 2027.',
}
export default function Page() { return <Clip /> }
