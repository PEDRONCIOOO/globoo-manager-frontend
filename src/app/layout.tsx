import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import ProtectedLayout from '@/components/auth/providers'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from 'next-themes'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Globoo RH',
  description: 'Sistema de Gestão de Recursos Humanos da Globoo',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning={true}>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ProtectedLayout>
            {children}
          </ProtectedLayout>
          <Toaster 
            position="top-right"
            expand={true}
            richColors={true}
            closeButton={false}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}