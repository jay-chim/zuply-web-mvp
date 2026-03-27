import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, Pill, User, Clock, Package } from "lucide-react";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

export default function PharmacistDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [note, setNote] = useState("");

  const { data: pendingOrders, isLoading: pendingLoading } = useQuery({
    queryKey: ["/api/admin/orders/pending"],
  });

  const { data: allOrders, isLoading: allLoading } = useQuery({
    queryKey: ["/api/admin/orders"],
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ orderId, action, note }: { orderId: number; action: string; note: string }) => {
      const res = await apiRequest("POST", `/api/admin/orders/${orderId}/review`, {
        action,
        note,
        reviewedBy: 1,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      setSelectedOrder(null);
      setNote("");
      toast({ title: "審核完成" });
    },
    onError: (e: any) => {
      toast({ title: "審核失敗", description: e.message, variant: "destructive" });
    },
  });

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      PENDING_PAYMENT: { label: "等待付款", variant: "outline" },
      PAID: { label: "已付款", variant: "secondary" },
      PENDING_REVIEW: { label: "待審核", variant: "default" },
      APPROVED: { label: "已批准", variant: "secondary" },
      REJECTED: { label: "已拒絕", variant: "destructive" },
      SHIPPED: { label: "已發貨", variant: "outline" },
    };
    const s = map[status] || { label: status, variant: "outline" as const };
    return <Badge variant={s.variant} className="text-xs">{s.label}</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation("/")} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
              <ArrowLeft className="w-4 h-4" /> 返回
            </button>
            <span className="text-sm font-bold">藥劑師審核後台</span>
          </div>
          <Badge variant="outline" className="gap-1">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            審核中
          </Badge>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Tabs defaultValue="pending">
          <TabsList className="mb-4">
            <TabsTrigger value="pending" className="gap-1" data-testid="tab-pending">
              <Clock className="w-3.5 h-3.5" /> 待審核
              {pendingOrders && pendingOrders.length > 0 && (
                <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">{pendingOrders.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="all" className="gap-1" data-testid="tab-all">
              <Package className="w-3.5 h-3.5" /> 全部訂單
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {pendingLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : !pendingOrders || pendingOrders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-500" />
                  <p className="text-sm">目前沒有待審核的訂單</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {pendingOrders.map((order: any) => (
                  <OrderCard key={order.id} order={order} onReview={() => { setSelectedOrder(order); setNote(""); }} statusBadge={statusBadge} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="all">
            {allLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : !allOrders || allOrders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <p className="text-sm">暫無訂單記錄</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {allOrders.map((order: any) => (
                  <OrderCard key={order.id} order={order} statusBadge={statusBadge} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-8 pt-4 border-t border-border">
          <PerplexityAttribution />
        </div>
      </main>

      {/* Review Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>審核訂單 #{selectedOrder?.id}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4 pt-2">
              {/* Formula Details */}
              {selectedOrder.formula && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">配方詳情（{selectedOrder.formula.totalPills} 粒 · {selectedOrder.formula.packType === "SINGLE" ? "單包" : "雙包"}）</p>
                  <div className="space-y-1">
                    {JSON.parse(selectedOrder.formula.items).map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-sm p-2 rounded bg-muted/50">
                        <span>{item.nameZh} ({item.name})</span>
                        <span className="text-muted-foreground">{item.tier} · HK${item.pricePerPill}</span>
                      </div>
                    ))}
                  </div>
                  {selectedOrder.formula.warnings && JSON.parse(selectedOrder.formula.warnings).length > 0 && (
                    <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-800 dark:text-amber-200">
                        {JSON.parse(selectedOrder.formula.warnings).map((w: string, i: number) => (
                          <p key={i}>{w}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* User Info */}
              {selectedOrder.user && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="w-4 h-4" />
                  <span>{selectedOrder.user.name} ({selectedOrder.user.email})</span>
                </div>
              )}

              {/* Note */}
              <div>
                <label className="text-sm font-medium block mb-1">備注（選填）</label>
                <Textarea
                  placeholder="如有需要修正的建議，請在此說明..."
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  data-testid="textarea-pharmacist-note"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  className="flex-1 gap-1"
                  onClick={() => reviewMutation.mutate({ orderId: selectedOrder.id, action: "APPROVED", note })}
                  disabled={reviewMutation.isPending}
                  data-testid="button-approve"
                >
                  <CheckCircle className="w-4 h-4" /> 批准
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 gap-1"
                  onClick={() => reviewMutation.mutate({ orderId: selectedOrder.id, action: "REJECTED", note })}
                  disabled={reviewMutation.isPending}
                  data-testid="button-reject"
                >
                  <XCircle className="w-4 h-4" /> 拒絕
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderCard({ order, onReview, statusBadge }: { order: any; onReview?: () => void; statusBadge: (s: string) => any }) {
  const items = order.formula ? JSON.parse(order.formula.items) : [];
  return (
    <Card className="hover-elevate" data-testid={`order-card-${order.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">訂單 #{order.id}</span>
              {statusBadge(order.status)}
            </div>
            {order.user && (
              <p className="text-xs text-muted-foreground mt-0.5">{order.user.name} · {order.user.email}</p>
            )}
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-primary">HK${order.totalPrice.toFixed(0)}</span>
            <p className="text-xs text-muted-foreground">{order.months} 個月</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mb-2">
          {items.slice(0, 5).map((item: any, i: number) => (
            <Badge key={i} variant="outline" className="text-xs">{item.nameZh}</Badge>
          ))}
          {items.length > 5 && <Badge variant="outline" className="text-xs">+{items.length - 5}</Badge>}
        </div>

        {order.formula && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Pill className="w-3 h-3" />
            <span>{order.formula.totalPills} 粒 · {order.formula.packType === "SINGLE" ? "每日一包" : "AM/PM 雙包"}</span>
          </div>
        )}

        {order.pharmacistNote && (
          <p className="text-xs mt-2 p-2 rounded bg-muted/50 text-muted-foreground">
            藥劑師備注：{order.pharmacistNote}
          </p>
        )}

        {onReview && (
          <Button size="sm" className="mt-3 w-full" onClick={onReview} data-testid={`button-review-${order.id}`}>
            開始審核
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
