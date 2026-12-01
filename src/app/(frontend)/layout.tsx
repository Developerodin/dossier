import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { Caveat } from 'next/font/google'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import Script from 'next/script'
import React from 'react'

import { AdminBar } from '@/components/AdminBar'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { BackToTop } from '@/components/magazine/BackToTop'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { draftMode } from 'next/headers'

import './globals.css'
import '@/components/magazine/magazine.css'
import { getServerSideURL } from '@/utilities/getURL'
import { JsonLd } from '@/components/JsonLd'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from '@/utilities/siteInfo'
import { organizationSchema, websiteSchema } from '@/utilities/structuredData'
import { absoluteHttpUrls } from '@/utilities/httpUrl'
import { getCachedGlobal } from '@/utilities/getGlobals'

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()
  const footerData = await getCachedGlobal('footer', 0)()
  const sameAs = absoluteHttpUrls((footerData?.socialLinks || []).map((link) => link.url))

  return (
    <html
      className={cn(GeistSans.variable, GeistMono.variable, caveat.variable)}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <InitTheme />
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <link href="/llms.txt" rel="alternate" title={`${SITE_NAME} llms.txt`} type="text/plain" />
        <JsonLd data={[organizationSchema(sameAs), websiteSchema()]} />
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "ypynq3q25z");
          `}
        </Script>
      </head>
      <body>
        <Providers>
          <AdminBar
            adminBarProps={{
              preview: isEnabled,
            }}
          />

          <Header />
          {children}
          <Footer />
          <BackToTop />
        </Providers>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-G60DP47NDD"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-G60DP47NDD');
          `}
        </Script>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  title: `${SITE_NAME} | ${SITE_TAGLINE}`,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
  },
}
