import type { Metadata } from 'next'
import { Career } from '@/components/Career'

export const metadata: Metadata = {
  title: 'Thi Chau, career and CV',
  description: 'CV of Thi Chau, Senior QA Engineer in Ho Chi Minh City: health insurance claims, API and database testing, Playwright and AI-assisted QA.',
}
export default function Page() { return <Career /> }
