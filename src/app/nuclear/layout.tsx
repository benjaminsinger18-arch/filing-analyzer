import { Schibsted_Grotesk } from 'next/font/google'
import '@/components/nuclear/nuclear.css'

const sans = Schibsted_Grotesk({ variable: '--font-nk', subsets: ['latin'] })

export default function NuclearLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${sans.variable} nk min-h-svh flex-1`}>{children}</div>
}
