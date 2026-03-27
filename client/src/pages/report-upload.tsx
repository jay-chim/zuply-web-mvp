import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "../App";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, FileUp, Loader2, FileText, CheckCircle } from "lucide-react";

export default function ReportUpload() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [reportId, setReportId] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground mb-4">請先登入以上傳體檢報告</p>
            <Button onClick={() => setLocation("/")}>返回首頁</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleUpload = async () => {
    if (!fileName) {
      toast({ title: "請選擇檔案", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const res = await apiRequest("POST", "/api/reports/upload", {
        userId: user.id,
        fileName,
      });
      const data = await res.json();
      setReportId(data.id);
      toast({ title: "上傳成功", description: "正在 AI 解析你的體檢報告..." });
    } catch (e: any) {
      toast({ title: "上傳失敗", description: e.message, variant: "destructive" });
    }
    setUploading(false);
  };

  const handleGenerate = async () => {
    if (!reportId) return;
    setGenerating(true);
    try {
      // Wait a moment for the simulated parsing
      await new Promise(r => setTimeout(r, 1500));
      const res = await apiRequest("POST", "/api/formulas/generate", {
        userId: user.id,
        reportId,
      });
      const data = await res.json();
      toast({ title: "配方生成完成" });
      setLocation(`/formula/${data.formula.id}`);
    } catch (e: any) {
      toast({ title: "生成失敗", description: e.message, variant: "destructive" });
    }
    setGenerating(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center">
          <button onClick={() => setLocation("/")} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" /> 返回
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h2 className="text-lg font-bold mb-1">上傳體檢報告</h2>
        <p className="text-sm text-muted-foreground mb-6">上傳你的血液檢查報告，AI 將自動解析指標並生成專屬配方</p>

        {!reportId ? (
          <Card className="border-dashed border-2 border-border">
            <CardContent className="p-8 text-center">
              <FileUp className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
              <p className="text-sm text-muted-foreground mb-4">支援 PDF、JPG、PNG 格式，上限 10MB</p>
              
              <div className="max-w-xs mx-auto space-y-3">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  id="file-upload"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) setFileName(file.name);
                  }}
                  data-testid="input-file"
                />
                <label
                  htmlFor="file-upload"
                  className="block w-full py-2 px-4 text-sm text-center border border-border rounded-lg cursor-pointer hover:bg-accent transition-colors"
                >
                  {fileName || "選擇檔案"}
                </label>

                <Button
                  onClick={handleUpload}
                  disabled={!fileName || uploading}
                  className="w-full gap-2"
                  data-testid="button-upload"
                >
                  {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> 上傳中...</> : "上傳報告"}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground mt-6">
                MVP 演示模式：上傳後將使用模擬數據生成配方。正式版本將接入 GPT-4o 進行實際報告解析。
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{fileName}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 text-green-500" /> 上傳成功，已完成 AI 解析
                  </p>
                </div>
              </div>

              <Button onClick={handleGenerate} disabled={generating} className="w-full gap-2" data-testid="button-generate">
                {generating ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> 生成配方中...</>
                ) : (
                  "根據報告生成個人化配方"
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
