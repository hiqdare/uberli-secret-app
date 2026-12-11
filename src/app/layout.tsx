import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { CssBaseline, ThemeProvider } from '@mui/material';
import theme from '@/lib/theme';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Onetime Secret Sharing - by uberli',
  description: 'Tool für sicheres Teilen von Informationen',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon_uberli_purple_256.png', sizes: '256x256', type: 'image/png' },
      { url: '/favicon_uberli_purple_512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon_uberli_purple_1024.png', sizes: '1024x1024', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = { themeColor: '#6E2E87' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <head>
        {/* Comfortaa is loaded from Google Fonts at runtime, as before the migration. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Comfortaa:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
