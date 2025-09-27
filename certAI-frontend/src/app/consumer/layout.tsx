import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import '../globals.css';
import { Toaster } from '@/components/ui/sonner';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CertAI - dApp Verification Platform",
  description: "Get your dApp verified and certified on the blockchain",
};

export default function ConsumerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
          <nav className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <a href="/consumer" className="flex items-center">
                    <h1 className="text-2xl font-bold text-indigo-600">
                      CertAI
                    </h1>
                    <span className="ml-2 text-sm text-gray-500">dApp Verification</span>
                  </a>
                </div>
                <div className="flex items-center space-x-4">
                  <a 
                    href="/consumer" 
                    className="text-sm text-indigo-600 hover:text-indigo-900 font-medium"
                  >
                    Submit Your App
                  </a>
                  <a 
                    href="/admin" 
                    className="text-sm text-gray-600 hover:text-gray-900"
                  >
                    Admin Dashboard
                  </a>
                </div>
              </div>
            </div>
          </nav>
          
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
          
          <footer className="bg-white border-t mt-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="text-center text-gray-600">
                <p>&copy; 2024 CertAI. Secure dApp verification on the blockchain.</p>
              </div>
            </div>
          </footer>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
