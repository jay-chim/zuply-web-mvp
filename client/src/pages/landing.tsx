import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "../App";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";
import { ClipboardList, FileUp, Brain, ShoppingCart, Shield, Sparkles, Pill, HeartPulse, Leaf } from "lucide-react";

export default function Landing() {
  const { user, login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({ email: "", name: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    setLoading(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const body = isRegister ? authForm : { email: authForm.email, password: authForm.password };
      const res = await apiRequest("POST", endpoint, body);
      const data = await res.json();
      login(data);
      setShowAuth(false);
      toast({ title: isRegister ? "帳號建立成功" : "登入成功", description: `歡迎，${data.name}` });
    } catch (e: any) {
      toast({ title: "錯誤", description: e.message || "操作失敗", variant: "destructive" });
    }
    setLoading(false);
  };

  const navigateTo = (path: string) => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    setLocation(path);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg width="32" height="32" viewBox="0 0 40 40" fill="none" aria-label="Zuply logo">
              <rect x="2" y="2" width="36" height="36" rx="10" stroke="hsl(var(--primary))" strokeWidth="2.5" fill="none" />
              <path d="M12 14h16l-16 12h16" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-lg font-bold tracking-tight">Zuply</span>
            <span className="text-xs text-muted-foreground ml-1">臻沛</span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">{user.name}</span>
                {user.role === "ADMIN" || user.role === "PHARMACIST" ? (
                  <Link href="/admin">
                    <Button variant="outline" size="sm" data-testid="link-admin">審核後台</Button>
                  </Link>
                ) : null}
              </div>
            ) : (
              <Button size="sm" onClick={() => setShowAuth(true)} data-testid="button-login">登入 / 註冊</Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Leaf className="w-4 h-4" />
              <span>100% 日本製造</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight leading-tight mb-4" style={{ lineHeight: 1.2 }}>
              你的每日營養配方
            </h1>
            <p className="text-base text-muted-foreground mb-8 max-w-xl leading-relaxed">
              5 分鐘了解你，每月為你調配專屬營養組合。AI 智能分析，藥劑師審核把關，每天撕開一袋就好。
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" className="gap-2" onClick={() => navigateTo("/questionnaire")} data-testid="button-start-questionnaire">
                <ClipboardList className="w-4 h-4" />
                填寫健康問卷
              </Button>
              <Button variant="outline" size="lg" className="gap-2" onClick={() => navigateTo("/upload")} data-testid="button-upload-report">
                <FileUp className="w-4 h-4" />
                上傳體檢報告
              </Button>
            </div>
          </div>
        </div>
        {/* Decorative gradient */}
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 70% 30%, hsl(var(--primary)), transparent 70%)" }} />
      </section>

      {/* How It Works */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-lg font-bold mb-2 text-center">如何運作</h2>
          <p className="text-sm text-muted-foreground text-center mb-10">四步獲取你的個人化營養方案</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: ClipboardList, title: "填寫問卷", desc: "5 分鐘健康評估，了解你的需求與目標" },
              { icon: Brain, title: "AI 分析", desc: "智能配方引擎根據你的數據生成專屬方案" },
              { icon: Shield, title: "藥劑師審核", desc: "註冊藥劑師把關，確保每份配方安全合規" },
              { icon: ShoppingCart, title: "每月配送", desc: "日本製造，每日一包，準時送到你手中" },
            ].map(({ icon: Icon, title, desc }, i) => (
              <Card key={i} className="border border-border bg-background">
                <CardContent className="p-5">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-sm font-semibold mb-1">{title}</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex flex-col items-start gap-3">
              <Pill className="w-6 h-6 text-primary" />
              <h3 className="text-sm font-semibold">每粒精準定價</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Basic HK$1.2 / Advanced HK$1.8 / Premium HK$4.0 / Flagship HK$5.8 — 透明定價，按需配置。
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <HeartPulse className="w-6 h-6 text-primary" />
              <h3 className="text-sm font-semibold">GLP-1 專屬方案</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                專為 GLP-1 減重用戶設計的營養防護盾，針對性補充流失的微量元素與蛋白質。
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <Sparkles className="w-6 h-6 text-primary" />
              <h3 className="text-sm font-semibold">智能 AM/PM 分包</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                超過 6 粒自動分為早晚兩包，水溶性與脂溶性成分智能分配，最佳化吸收效率。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-lg font-bold mb-2 text-center">忠誠折扣</h2>
          <p className="text-sm text-muted-foreground text-center mb-8">訂閱越長，價格越優</p>
          <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            {[
              { months: "1 個月", discount: "原價", badge: "" },
              { months: "2 個月", discount: "9 折", badge: "熱門" },
              { months: "3 個月", discount: "85 折", badge: "最優惠" },
            ].map(({ months, discount, badge }, i) => (
              <Card key={i} className={`border ${i === 2 ? "border-primary ring-1 ring-primary/20" : "border-border"}`}>
                <CardContent className="p-5 text-center">
                  {badge && (
                    <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary mb-2">
                      {badge}
                    </span>
                  )}
                  <div className="text-sm font-bold">{months}</div>
                  <div className="text-lg font-bold text-primary mt-1">{discount}</div>
                  <p className="text-xs text-muted-foreground mt-2">+ AI 費用 HK$3/日 + 包裝費 HK$1/日</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-muted-foreground">
            &copy; 2026 Zuply Health Limited 臻沛. Made in Japan.
          </div>
          <PerplexityAttribution />
        </div>
      </footer>

      {/* Auth Dialog */}
      <Dialog open={showAuth} onOpenChange={setShowAuth}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{isRegister ? "建立帳號" : "登入"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            {isRegister && (
              <Input
                placeholder="姓名"
                value={authForm.name}
                onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                data-testid="input-name"
              />
            )}
            <Input
              type="email"
              placeholder="電子郵件"
              value={authForm.email}
              onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              data-testid="input-email"
            />
            <Input
              type="password"
              placeholder="密碼"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              data-testid="input-password"
            />
            <Button className="w-full" onClick={handleAuth} disabled={loading} data-testid="button-submit-auth">
              {loading ? "處理中..." : isRegister ? "註冊" : "登入"}
            </Button>
            <button
              className="w-full text-xs text-muted-foreground hover:text-foreground text-center py-1"
              onClick={() => setIsRegister(!isRegister)}
              data-testid="button-toggle-auth"
            >
              {isRegister ? "已有帳號？登入" : "沒有帳號？註冊"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
