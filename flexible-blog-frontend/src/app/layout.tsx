import '../styles/globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Flexible Blog',
  description: 'A simple blogging platform',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-theme="light" lang="en">
      <body className="min-h-screen bg-base-100 text-base-content">
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-base-300">
            <div className="navbar container mx-auto">
              <a className="btn btn-ghost text-xl" href="/">Flexible Blog</a>
              <div className="ml-auto">
                <a className="btn btn-ghost" href="/admin">Admin</a>
              </div>
            </div>
          </header>
          <main className="container mx-auto flex-1 p-4">{children}</main>
          <footer className="border-t border-base-300">
            <div className="container mx-auto p-4 text-sm opacity-70">© {new Date().getFullYear()} Flexible Blog</div>
          </footer>
        </div>
      </body>
    </html>
  );
}
