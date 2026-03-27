import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ShoppingCart, Sun, Moon, AlertTriangle, Pill, Info } from "lucide-react";
import type { Formula } from "@shared/schema";

export default function FormulaResult() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  const { data: formula, isLoading } = useQuery<Formula>({
    queryKey: ["/api/formulas", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/formulas/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch formula");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto space-y-4 pt-16">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!formula) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">找不到此配方</p>
            <Button className="mt-4" onClick={() => setLocation("/")}>返回首頁</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const items = JSON.parse(formula.items);
  const amPack = formula.amPack ? JSON.parse(formula.amPack) : [];
  const pmPack = formula.pmPack ? JSON.parse(formula.pmPack) : [];
  const warnings = formula.warnings ? JSON.parse(formula.warnings) : [];

  const tierColors: Record<string, string> = {
    basic: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    advanced: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    premium: "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    flagship: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  };

  const tierLabels: Record<string, string> = {
    basic: "Basic",
    advanced: "Advanced",
    premium: "Premium",
    flagship: "Flagship",
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={() => setLocation("/")} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" /> 返回
          </button>
          <Button size="sm" className="gap-1" onClick={() => setLocation(`/cart/${formula.id}`)} data-testid="button-to-cart">
            <ShoppingCart className="w-4 h-4" /> 加入購物車
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Formula Header */}
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-1">你的個人化配方</h2>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Pill className="w-4 h-4" />
            <span>每日 {formula.totalPills} 粒</span>
            <span>·</span>
            <Badge variant="outline" className="text-xs">
              {formula.packType === "SINGLE" ? "每日一包" : "AM/PM 雙包"}
            </Badge>
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <Card className="mb-4 border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700">
            <CardContent className="p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                {warnings.map((w: string, i: number) => (
                  <p key={i} className="text-sm text-amber-800 dark:text-amber-200">{w}</p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* AM/PM Split Display */}
        {formula.packType === "DOUBLE" ? (
          <div className="space-y-4">
            {/* AM/PM explanation */}
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  你的配方有 {formula.totalPills} 粒補充劑，分為早晚兩包比較好服用。每包的成分已經智能分配，確保最佳組合。
                </p>
              </CardContent>
            </Card>

            {/* AM Pack */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sun className="w-4 h-4 text-amber-500" /> 早晨包 AM · {amPack.length} 粒
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {amPack.map((item: any, i: number) => (
                  <SupplementItem key={i} item={item} tierColors={tierColors} tierLabels={tierLabels} />
                ))}
              </CardContent>
            </Card>

            {/* PM Pack */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-400" /> 晚間包 PM · {pmPack.length} 粒
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {pmPack.map((item: any, i: number) => (
                  <SupplementItem key={i} item={item} tierColors={tierColors} tierLabels={tierLabels} />
                ))}
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">每日一包 · {items.length} 粒</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {items.map((item: any, i: number) => (
                <SupplementItem key={i} item={item} tierColors={tierColors} tierLabels={tierLabels} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-muted-foreground mt-6 p-3 bg-muted/50 rounded-lg">
          {formula.disclaimer}
        </p>

        {/* CTA */}
        <div className="mt-6">
          <Button className="w-full gap-2" size="lg" onClick={() => setLocation(`/cart/${formula.id}`)} data-testid="button-proceed-cart">
            <ShoppingCart className="w-4 h-4" /> 選擇方案並結帳
          </Button>
        </div>
      </main>
    </div>
  );
}

function SupplementItem({ item, tierColors, tierLabels }: {
  item: any;
  tierColors: Record<string, string>;
  tierLabels: Record<string, string>;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-background" data-testid={`supplement-${item.name}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{item.nameZh}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded ${tierColors[item.tier] || ""}`}>
            {tierLabels[item.tier] || item.tier}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.reasoningZh}</p>
      </div>
      <div className="text-right shrink-0 ml-3">
        <span className="text-sm font-semibold">HK${item.pricePerPill.toFixed(1)}</span>
        <span className="text-xs text-muted-foreground block">/粒/日</span>
      </div>
    </div>
  );
}
