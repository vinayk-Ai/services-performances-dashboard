import './globals.css';

export const metadata = {
  title: 'Service Operations',
  description: 'Daily service health and emerging regressions',
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
