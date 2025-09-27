'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const [pendingTransactions, setPendingTransactions] = useState(0);

  useEffect(() => {
    const fetchPendingTransactions = async () => {
      try {
        const response = await fetch('/api/blockchain/transactions?status=pending');
        const result = await response.json();
        if (result.success) {
          setPendingTransactions(result.count);
        }
      } catch (error) {
        console.error('Failed to fetch pending transactions:', error);
      }
    };

    fetchPendingTransactions();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchPendingTransactions, 30000);
    return () => clearInterval(interval);
  }, []);

  const navigationItems = [
    {
      title: 'Dashboard',
      href: '/admin/dashboard',
      description: 'Overview of verification system',
      badge: ''
    },
    {
      title: 'Consumer Apps',
      href: '/admin/consumer-apps',
      description: 'Apps submitted by consumers',
      badge: '0'
    },
    {
      title: 'Blockchain Transactions',
      href: '/admin/blockchain-transactions',
      description: 'Pending blockchain transactions to sign',
      badge: pendingTransactions.toString()
    }
  ];

  return (
    <div className={cn('flex h-full w-64 flex-col border-r bg-background', className)}>
      <div className="flex h-16 items-center border-b px-6">
        <h1 className="text-xl font-semibold">CertAI Admin</h1>
      </div>
      
      <nav className="flex-1 space-y-1 p-4">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground'
              )}
            >
              <div className="flex flex-col">
                <span>{item.title}</span>
                <span className="text-xs text-muted-foreground">
                  {item.description}
                </span>
              </div>
              <Badge variant="secondary" className="ml-2">
                {item.badge}
              </Badge>
            </Link>
          );
        })}
      </nav>
      
      <div className="border-t p-4">
        <div className="text-xs text-muted-foreground">
          <p>CertAI Admin Dashboard</p>
          <p>Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
}
