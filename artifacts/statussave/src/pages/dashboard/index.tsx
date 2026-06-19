import { useGetAnalyticsSummary, useListProducts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Eye, MessageCircle, TrendingUp, Plus } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";

export default function DashboardHome() {
  const { data: stats, isLoading: isLoadingStats } = useGetAnalyticsSummary({ period: '7d' });
  const { data: products, isLoading: isLoadingProducts } = useListProducts({ status: 'active' });

  const recentProducts = products?.slice(0, 5) || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <Link href="/dashboard/products/new">
          <Button className="font-bold">
            <Plus className="mr-2 h-4 w-4" />
            New Product
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Active Products" 
          value={stats?.activeProducts} 
          icon={Package} 
          isLoading={isLoadingStats} 
        />
        <StatCard 
          title="Total Views" 
          value={stats?.totalViews} 
          icon={Eye} 
          isLoading={isLoadingStats} 
        />
        <StatCard 
          title="WhatsApp Clicks" 
          value={stats?.totalWhatsappClicks} 
          icon={MessageCircle} 
          isLoading={isLoadingStats} 
        />
        <StatCard 
          title="Conversion Rate" 
          value={stats ? `${(stats.conversionRate * 100).toFixed(1)}%` : undefined} 
          icon={TrendingUp} 
          isLoading={isLoadingStats} 
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold tracking-tight">Recent Products</h2>
          <Link href="/dashboard/products">
            <Button variant="link" className="text-primary">View all</Button>
          </Link>
        </div>
        
        {isLoadingProducts ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
        ) : recentProducts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center h-48 text-center">
              <Package className="h-10 w-10 text-muted-foreground mb-4 opacity-20" />
              <p className="text-lg font-medium">No products yet</p>
              <p className="text-sm text-muted-foreground mb-4">Add your first product to get started.</p>
              <Link href="/dashboard/products/new">
                <Button variant="outline">Add Product</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {recentProducts.map(product => (
              <Link key={product.id} href={`/dashboard/products/${product.id}/edit`}>
                <Card className="hover-elevate cursor-pointer transition-all border-zinc-200 dark:border-zinc-800">
                  <CardContent className="p-4 flex gap-4">
                    <div className="w-16 h-16 rounded-md bg-muted overflow-hidden flex-shrink-0">
                      {product.imageUrl ? (
                        <img src={getImageUrl(product.imageUrl)} alt={product.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <h3 className="font-semibold truncate">{product.title}</h3>
                      <p className="text-sm text-primary font-bold">{formatCurrency(product.price, product.currency)}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, isLoading }: { title: string, value?: string | number, icon: any, isLoading: boolean }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value || 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
