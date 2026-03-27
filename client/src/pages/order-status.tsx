import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CheckCircle, Clock, XCircle, Truck, Package } from "lucide-react";
import type { Order } from "@shared/schema";

const STATUS_MAP: Record<string, { label: string; icon: any; color: string }> = {
  PENDING_PAYMENT: { label: "等待付款", icon: Clock, color: "text-amber-500" },
  PAID: { label: "已付款", icon: CheckCircle, color: "text-blue-500" },
  PENDING_REVIEW: { label: "藥劑師審核中", icon: Clock, color: "text-amber-500" },
  APPROVED: { label: "已批准", icon: CheckCircle, color: "text-green-500" },
  REJECTED: { label: "已拒絕", icon: XCircle, color: "text-red-500" },
  SHIPPED: { label: "已發貨", icon: Truck, color: "text-primary" },
};

export default function OrderStatus() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ["/api/orders", params.id],
    queryFn: async () => {
      // We need to fetch order from admin endpoint for now
      const res = await fetch("/api/admin/orders");
      const orders = await res.json();
      return orders.find((o: any) => o.id === parseInt(params.id));
    },
    refetchInterval: 5000, // Poll for updates
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto space-y-4 pt-16">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">找不到此訂單</p>
            <Button className="mt-4" onClick={() => setLocation("/")}>返回首頁</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = STATUS_MAP[order.status] || STATUS_MAP.PENDING_PAYMENT;
  const StatusIcon = status.icon;

  const steps = [
    { key: "PAID", label: "已付款" },
    { key: "PENDING_REVIEW", label: "藥劑師審核" },
    { key: "APPROVED", label: "審核通過" },
    { key: "SHIPPED", label: "發貨" },
  ];

  const currentStepIndex = steps.findIndex(s => s.key === order.status);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center">
          <button onClick={() => setLocation("/")} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" /> 返回首頁
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center">
          <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
            order.status === "APPROVED" || order.status === "SHIPPED" ? "bg-green-50 dark:bg-green-900/20" :
            order.status === "REJECTED" ? "bg-red-50 dark:bg-red-900/20" :
            "bg-amber-50 dark:bg-amber-900/20"
          }`}>
            <StatusIcon className={`w-8 h-8 ${status.color}`} />
          </div>
          <h2 className="text-lg font-bold">{status.label}</h2>
          <p className="text-sm text-muted-foreground mt-1">訂單 #{order.id}</p>
        </div>

        {/* Progress Steps */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              {steps.map((s, i) => {
                const isCompleted = i <= currentStepIndex;
                const isCurrent = i === currentStepIndex;
                return (
                  <div key={s.key} className="flex flex-col items-center flex-1">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      isCompleted ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                    } ${isCurrent ? "ring-2 ring-primary/30" : ""}`}>
                      {isCompleted ? <CheckCircle className="w-4 h-4" /> : i + 1}
                    </div>
                    <span className={`text-xs mt-2 text-center ${isCompleted ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                      {s.label}
                    </span>
                    {i < steps.length - 1 && (
                      <div className={`hidden sm:block absolute h-0.5 w-full ${isCompleted ? "bg-primary" : "bg-muted"}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Order Details */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">訂閱時長</span>
              <span>{order.months} 個月</span>
            </div>
            {order.discountPercent > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">忠誠折扣</span>
                <Badge variant="outline" className="text-xs">{order.discountPercent}% OFF</Badge>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">包裝方式</span>
              <span>每日一包 × {order.months * 30} 天</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-2 border-t border-border">
              <span>總金額</span>
              <span className="text-primary">HK${order.totalPrice.toFixed(0)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Pharmacist Note */}
        {order.pharmacistNote && (
          <Card className={order.status === "REJECTED" ? "border-red-300 bg-red-50 dark:bg-red-900/20" : "border-green-300 bg-green-50 dark:bg-green-900/20"}>
            <CardContent className="p-4">
              <p className="text-sm font-medium mb-1">藥劑師備注</p>
              <p className="text-sm text-muted-foreground">{order.pharmacistNote}</p>
            </CardContent>
          </Card>
        )}

        {order.status === "PENDING_REVIEW" && (
          <p className="text-xs text-muted-foreground text-center">
            訂單正在等待藥劑師審核，通常在 24 小時內完成。此頁面會自動刷新。
          </p>
        )}

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 gap-1" onClick={() => setLocation("/")} data-testid="button-home">
            <Package className="w-4 h-4" /> 返回首頁
          </Button>
          {(order.status === "APPROVED" || order.status === "REJECTED") && (
            <Button className="flex-1 gap-1" onClick={() => setLocation("/questionnaire")} data-testid="button-new-formula">
              重新生成配方
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
