import { useState } from "react";
import {
  useGetAnalyticsSummary,
  useGetTopProducts,
  getGetAnalyticsSummaryQueryKey,
  getGetTopProductsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, MessageCircle, Package, TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { getImageUrl } from "@/lib/imageUrl";

type Period = "7d" | "30d" | "all";

const periodOptions: { value: Period; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("7d");

  const { data: stats, isLoading: isLoadingStats } = useGetAnalyticsSummary(
    { period },
    { query: { queryKey: getGetAnalyticsSummaryQueryKey({ period }) } }
  );

  const { data: topProducts, isLoading: isLoadingTop } = useGetTopProducts(
    { period, limit: 10 },
    { query: { queryKey: getGetTopProductsQueryKey({ period, limit: 10 }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <div className="flex gap-2">
          {periodOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPeriod(opt.value)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                period === opt.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Products"
          icon={<Package className="h-5 w-5 text-muted-foreground" />}
          value={stats?.totalProducts}
          isLoading={isLoadingStats}
        />
        <StatCard
          title="Active Products"
          icon={<Package className="h-5 w-5 text-primary" />}
          value={stats?.activeProducts}
          isLoading={isLoadingStats}
        />
        <StatCard
          title="Total Views"
          icon={<Eye className="h-5 w-5 text-muted-foreground" />}
          value={stats?.totalViews}
          isLoading={isLoadingStats}
        />
        <StatCard
          title="WhatsApp Clicks"
          icon={<MessageCircle className="h-5 w-5 text-muted-foreground" />}
          value={stats?.totalWhatsappClicks}
          isLoading={isLoadingStats}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Conversion Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingStats ? (
            <Skeleton className="h-12 w-24" />
          ) : (
            <div>
              <span className="text-4xl font-extrabold text-primary">{stats?.conversionRate ?? 0}%</span>
              <p className="text-sm text-muted-foreground mt-1">
                of views led to a WhatsApp order tap
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Products</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingTop ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : !topProducts?.length ? (
            <p className="text-muted-foreground text-sm py-4 text-center">No data yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground text-left">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 font-medium text-right">Views</th>
                    <th className="pb-2 font-medium text-right">WA Taps</th>
                    <th className="pb-2 font-medium text-right">Conversion</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, i) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-3 flex items-center gap-3">
                        <span className="text-muted-foreground w-5 text-right">{i + 1}.</span>
                        {p.imageUrl && (
                          <img
                            src={getImageUrl(p.imageUrl)}
                            className="w-8 h-8 rounded-md object-cover"
                            alt=""
                          />
                        )}
                        <span className="font-medium line-clamp-1">{p.title}</span>
                      </td>
                      <td className="py-3 text-right">{p.viewCount}</td>
                      <td className="py-3 text-right">{p.whatsappClickCount}</td>
                      <td className="py-3 text-right text-primary font-medium">{p.conversionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ title, icon, value, isLoading }: { title: string; icon: React.ReactNode; value?: number; isLoading: boolean }) {
  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-2xl font-bold">{value ?? 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
