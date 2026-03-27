import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "../App";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CreditCard, Loader2, Check, Package, Shield } from "lucide-react";
import type { Formula } from "@shared/schema";

export default function Cart() {
  const params = useParams<{ formulaId: string }>();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [months, setMonths] = useState(1);
  const [processing, setProcessing] = useState(false);

  const { data: formula, isLoading: formulaLoading } = useQuery<Formula>({
    queryKey: ["/api/formulas", params.formulaId],
    queryFn: async () => {
      const res = await fetch(`/api/formulas/${params.formulaId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: pricing, isLoading: pricingLoading } = useQuery({
    queryKey: ["/api/pricing", params.formulaId, months],
    queryFn: async () => {
      const res = await apiRequest("POST", "/api/pricing/calculate", {
        formulaId: parseInt(params.formulaId),
        months,
      });
      return res.json();
    },
    enabled: !!formula,
  });

  const handleCheckout = async () => {
    if (!user || !formula) return;
    setProcessing(true);
    try {
      // Create order
      const orderRes = await apiRequest("POST", "/api/orders/create", {
        userId: user.id,
        formulaId: formula.id,
        months,
      });
      const order = await orderRes.json();

      // Simulate payment
      await apiRequest("POST", `/api/orders/${order.id}/pay`, {});
      
      toast({ title: "付款成功", description: "訂單已進入藥劑師審核流程" });
      setLocation(`/order/${order.id}`);
    } catch (e: any) {
      toast({ title: "付款失敗", description: e.message, variant: "destructive" });
    }
    setProcessing(false);
  };

  if (formulaLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto space-y-4 pt-16">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!formula) return null;

  const items = JSON.parse(formula.items);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center">
          <button onClick={() => setLocation(`/formula/${formula.id}`)} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" /> 返回配方
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h2 className="text-lg font-bold mb-1">選擇方案</h2>
          <p className="text-sm text-muted-foreground">選擇你的訂閱時長，越長越優惠</p>
        </div>

        {/* Duration Selection */}
        <RadioGroup
          value={months.toString()}
          onValueChange={v => setMonths(parseInt(v))}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { val: 1, label: "1 個月", discount: "原價", popular: false },
            { val: 2, label: "2 個月", discount: "9 折", popular: true },
            { val: 3, label: "3 個月", discount: "85 折", popular: false },
          ].map(({ val, label, discount, popular }) => (
            <label
              key={val}
              className={`relative flex flex-col items-center p-4 rounded-lg border cursor-pointer transition-colors ${
                months === val
                  ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                  : "border-border hover:bg-accent"
              }`}
              data-testid={`radio-months-${val}`}
            >
              <RadioGroupItem value={val.toString()} className="sr-only" />
              {popular && (
                <Badge className="absolute -top-2 text-xs bg-primary text-white">熱門</Badge>
              )}
              <span className="text-sm font-semibold">{label}</span>
              <span className="text-xs text-primary font-medium mt-1">{discount}</span>
            </label>
          ))}
        </RadioGroup>

        {/* Order Summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Package className="w-4 h-4" /> 訂單摘要
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Items */}
            {items.map((item: any, i: number) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{item.nameZh}</span>
                <span>HK${item.pricePerPill.toFixed(1)}/粒/日</span>
              </div>
            ))}

            <Separator />

            {pricingLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
            ) : pricing ? (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    補充劑費用（{pricing.totalDays} 天）
                  </span>
                  <span>HK${pricing.subtotal.toFixed(0)}</span>
                </div>
                {pricing.discountPercent > 0 && (
                  <div className="flex justify-between text-sm text-primary">
                    <span>忠誠折扣 (-{pricing.discountPercent}%)</span>
                    <span>-HK${(pricing.subtotal - pricing.discountedSubtotal).toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">AI 分析費（HK$3/日）</span>
                  <span>HK${pricing.aiFee.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">獨立包裝費（HK$1/日）</span>
                  <span>HK${pricing.packagingFee.toFixed(0)}</span>
                </div>

                <Separator />

                <div className="flex justify-between text-base font-bold">
                  <span>合計</span>
                  <span className="text-primary">HK${pricing.totalPrice.toFixed(0)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  約 HK${(pricing.totalPrice / pricing.totalDays).toFixed(1)}/日
                </p>
              </>
            ) : null}
          </CardContent>
        </Card>

        {/* Trust Signals */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
            <Shield className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">藥劑師審核把關</span>
          </div>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
            <Check className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">100% 日本製造</span>
          </div>
        </div>

        {/* Checkout Button */}
        <Button
          className="w-full gap-2"
          size="lg"
          onClick={handleCheckout}
          disabled={processing || !pricing}
          data-testid="button-checkout"
        >
          {processing ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> 處理中...</>
          ) : (
            <><CreditCard className="w-4 h-4" /> 確認付款 {pricing ? `HK$${pricing.totalPrice.toFixed(0)}` : ""}</>
          )}
        </Button>
        <p className="text-xs text-muted-foreground text-center">
          MVP 演示模式：模擬付款流程。正式版本將接入 Stripe 支付。
        </p>
      </main>
    </div>
  );
}
