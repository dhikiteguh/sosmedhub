import type { AppProps } from 'next/app';
import '@/styles/globals.css';
import SyncProvider from '@/components/SyncProvider';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <SyncProvider>
      <Component {...pageProps} />
    </SyncProvider>
  );
}
