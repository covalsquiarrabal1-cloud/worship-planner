// Layout prototype for testing new screens on localhost. Sample data only.
// Not available in production builds.

import { notFound } from 'next/navigation'
import { Montserrat } from 'next/font/google'
import { Header, BottomNav } from './_ui'
import { C } from './_tokens'

const font = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'] })

export default function PrototipoLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') notFound()

  return (
    <div className={`${font.className} min-h-screen`} style={{ color: C.text, background: `radial-gradient(ellipse at top, rgba(94,230,192,.07), transparent 55%), ${C.bg}` }}>
      <Header />
      <main className="mx-auto max-w-xl flex flex-col gap-6 px-5 pb-32 pt-8">{children}</main>
      <BottomNav />
    </div>
  )
}
