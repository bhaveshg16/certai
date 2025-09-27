import { Header } from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function AdminDashboard() {
  return (
    <>
      <Header 
        title="Admin Dashboard" 
        description="CertAI dApp Verification & Certification System"
      />
      
      <div className="flex-1 overflow-auto p-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Blockchain Transactions</CardTitle>
              <Badge variant="destructive">1</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">1</div>
              <p className="text-xs text-muted-foreground">
                Pending transactions ready for signing
              </p>
              <Link href="/admin/blockchain-transactions" className="text-sm text-blue-600 hover:underline">
                Sign & Deploy →
              </Link>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Consumer Apps</CardTitle>
              <Badge variant="outline">0</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">
                Apps submitted by consumers
              </p>
              <Link href="/admin/consumer-apps" className="text-sm text-blue-600 hover:underline">
                View all →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">System Status</CardTitle>
              <Badge variant="default">Online</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">✅</div>
              <p className="text-xs text-muted-foreground">
                All systems operational
              </p>
              <div className="text-xs text-green-600 mt-2">
                • Backend: Running<br/>
                • Database: Connected<br/>
                • IPFS: Active<br/>
                • Blockchain: Sepolia Testnet
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common admin tasks and system management
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <h4 className="font-medium">Blockchain Management</h4>
                  <div className="space-y-2">
                    <Link href="/admin/blockchain-transactions" className="block p-3 border rounded-lg hover:bg-gray-50">
                      <div className="font-medium">Sign Pending Transactions</div>
                      <div className="text-sm text-gray-600">Approve and deploy to Sepolia testnet</div>
                    </Link>
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">System Information</h4>
                  <div className="text-sm space-y-1">
                    <div>• Network: Sepolia Testnet</div>
                    <div>• Contract: 0xeC4294d2F09916538f816c29C08c4f41dD342A11</div>
                    <div>• IPFS: Lighthouse Gateway</div>
                    <div>• Database: SQLite Local</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}