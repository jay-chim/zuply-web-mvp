import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "../App";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";

const HEALTH_GOALS = [
  { value: "energy", label: "精力提升", labelZh: "提升日常精力與活力" },
  { value: "sleep", label: "睡眠改善", labelZh: "改善睡眠質量" },
  { value: "immunity", label: "免疫力", labelZh: "增強免疫系統" },
  { value: "cardiovascular", label: "心血管", labelZh: "心血管健康" },
  { value: "digestion", label: "腸胃消化", labelZh: "腸道與消化健康" },
  { value: "weight", label: "體重管理", labelZh: "體重管理與代謝" },
  { value: "skin_hair", label: "皮膚頭髮", labelZh: "皮膚與頭髮健康" },
  { value: "stress", label: "情緒壓力", labelZh: "緩解壓力與焦慮" },
  { value: "longevity", label: "抗衰老", labelZh: "延緩衰老與長壽" },
  { value: "metabolism", label: "代謝優化", labelZh: "優化新陳代謝" },
];

const SYMPTOMS = [
  { value: "fatigue", label: "容易疲勞" },
  { value: "poor_sleep", label: "入睡困難/淺眠" },
  { value: "brain_fog", label: "腦霧/注意力不集中" },
  { value: "muscle_pain", label: "肌肉酸痛" },
  { value: "bloating", label: "腹脹/消化不良" },
  { value: "dry_skin", label: "皮膚乾燥" },
  { value: "hair_loss", label: "掉髮增多" },
  { value: "mood_swings", label: "情緒波動" },
];

const MEDICAL_CONDITIONS = [
  { value: "hypertension", label: "高血壓" },
  { value: "high_cholesterol", label: "高血脂" },
  { value: "diabetes", label: "糖尿病/前期" },
  { value: "fatty_liver", label: "脂肪肝" },
  { value: "thyroid", label: "甲狀腺問題" },
  { value: "kidney", label: "腎功能問題" },
  { value: "ibs", label: "腸易激綜合症" },
];

const GLP1_SIDE_EFFECTS = [
  { value: "nausea", label: "噁心" },
  { value: "appetite_loss", label: "食慾顯著下降" },
  { value: "constipation", label: "便秘" },
  { value: "fatigue", label: "疲勞感" },
  { value: "hair_loss", label: "掉髮" },
  { value: "muscle_loss", label: "肌肉量下降" },
];

const TOTAL_STEPS = 5;

export default function Questionnaire() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [answers, setAnswers] = useState({
    age: 30,
    sex: "male" as string,
    heightCm: 170,
    weightKg: 70,
    isPregnant: false,
    isBreastfeeding: false,
    healthGoals: [] as string[],
    symptoms: [] as string[],
    stressLevel: 3,
    sleepHours: "7_to_9" as string,
    sleepIssues: [] as string[],
    dietType: "balanced" as string,
    exerciseFrequency: "1_2_times" as string,
    sunExposure: "less_15min" as string,
    smoking: false,
    alcohol: "none" as string,
    dietaryDeficiencies: [] as string[],
    isUsingGlp1: false,
    glp1Details: { medication: "", duration: "", sideEffects: [] as string[] },
    medicalConditions: [] as string[],
    currentMedications: "",
    currentlyTakingSupplements: false,
    currentSupplements: [] as string[],
    additionalContext: "",
  });

  const toggleArrayItem = (arr: string[], item: string, max?: number) => {
    if (arr.includes(item)) return arr.filter(i => i !== item);
    if (max && arr.length >= max) return arr;
    return [...arr, item];
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const res = await apiRequest("POST", "/api/questionnaire/submit", {
        userId: user.id,
        answers,
      });
      const data = await res.json();
      toast({ title: "分析完成", description: "您的個人化配方已生成" });
      setLocation(`/formula/${data.formula.id}`);
    } catch (e: any) {
      toast({ title: "提交失敗", description: e.message, variant: "destructive" });
    }
    setSubmitting(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground mb-4">請先登入以開始填寫健康問卷</p>
            <Button onClick={() => setLocation("/")}>返回首頁</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={() => step > 1 ? setStep(step - 1) : setLocation("/")} className="text-sm text-muted-foreground flex items-center gap-1" data-testid="button-back">
            <ArrowLeft className="w-4 h-4" /> {step > 1 ? "上一步" : "返回"}
          </button>
          <span className="text-sm font-medium">步驟 {step}/{TOTAL_STEPS}</span>
          <div className="w-16" />
        </div>
        <Progress value={(step / TOTAL_STEPS) * 100} className="h-1" />
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold mb-1">基本資料</h2>
              <p className="text-sm text-muted-foreground">我們只會問為你配方必須知道的事</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">年齡</Label>
                <Input type="number" value={answers.age} onChange={e => setAnswers({ ...answers, age: parseInt(e.target.value) || 0 })} data-testid="input-age" />
              </div>
              <div>
                <Label className="text-sm">生理性別</Label>
                <RadioGroup value={answers.sex} onValueChange={v => setAnswers({ ...answers, sex: v })} className="flex gap-3 mt-2">
                  {[["male", "男"], ["female", "女"], ["other", "其他"]].map(([v, l]) => (
                    <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={v} data-testid={`radio-sex-${v}`} /> {l}
                    </label>
                  ))}
                </RadioGroup>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">身高 (cm)</Label>
                <Input type="number" value={answers.heightCm} onChange={e => setAnswers({ ...answers, heightCm: parseInt(e.target.value) || 0 })} data-testid="input-height" />
              </div>
              <div>
                <Label className="text-sm">體重 (kg)</Label>
                <Input type="number" value={answers.weightKg} onChange={e => setAnswers({ ...answers, weightKg: parseInt(e.target.value) || 0 })} data-testid="input-weight" />
              </div>
            </div>

            {answers.sex === "female" && (
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox checked={answers.isPregnant} onCheckedChange={v => setAnswers({ ...answers, isPregnant: !!v })} /> 目前懷孕中
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox checked={answers.isBreastfeeding} onCheckedChange={v => setAnswers({ ...answers, isBreastfeeding: !!v })} /> 目前哺乳中
                </label>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Health Goals */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold mb-1">健康目標</h2>
              <p className="text-sm text-muted-foreground">選擇最多 3 個你最想改善的方向</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {HEALTH_GOALS.map(g => (
                <button
                  key={g.value}
                  onClick={() => setAnswers({ ...answers, healthGoals: toggleArrayItem(answers.healthGoals, g.value, 3) })}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    answers.healthGoals.includes(g.value)
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border bg-background hover:bg-accent"
                  }`}
                  data-testid={`button-goal-${g.value}`}
                >
                  <div className="text-sm font-medium">{g.label}</div>
                  <div className="text-xs text-muted-foreground">{g.labelZh}</div>
                </button>
              ))}
            </div>

            <div>
              <Label className="text-sm mb-2 block">近期自覺症狀（可多選）</Label>
              <div className="grid grid-cols-2 gap-2">
                {SYMPTOMS.map(s => (
                  <label key={s.value} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={answers.symptoms.includes(s.value)}
                      onCheckedChange={() => setAnswers({ ...answers, symptoms: toggleArrayItem(answers.symptoms, s.value) })}
                    />
                    {s.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm mb-2 block">壓力水平：{answers.stressLevel}/5</Label>
              <Slider
                value={[answers.stressLevel]}
                onValueChange={v => setAnswers({ ...answers, stressLevel: v[0] })}
                min={1} max={5} step={1}
                data-testid="slider-stress"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>低壓力</span><span>高壓力</span>
              </div>
            </div>

            <div>
              <Label className="text-sm mb-2 block">每日平均睡眠時數</Label>
              <RadioGroup value={answers.sleepHours} onValueChange={v => setAnswers({ ...answers, sleepHours: v })} className="grid grid-cols-2 gap-2">
                {[["less_than_5", "少於 5 小時"], ["5_to_7", "5-7 小時"], ["7_to_9", "7-9 小時"], ["more_than_9", "9 小時以上"]].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 text-sm p-2 rounded border border-border cursor-pointer hover:bg-accent">
                    <RadioGroupItem value={v} /> {l}
                  </label>
                ))}
              </RadioGroup>
            </div>
          </div>
        )}

        {/* Step 3: Lifestyle */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold mb-1">生活方式</h2>
              <p className="text-sm text-muted-foreground">幫助我們了解你的日常習慣</p>
            </div>

            <div>
              <Label className="text-sm mb-2 block">飲食類型</Label>
              <RadioGroup value={answers.dietType} onValueChange={v => setAnswers({ ...answers, dietType: v })} className="grid grid-cols-2 gap-2">
                {[["balanced", "均衡飲食"], ["vegetarian", "素食"], ["vegan", "純素"], ["low_carb", "低碳水"], ["keto", "生酮"], ["other", "其他"]].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 text-sm p-2 rounded border border-border cursor-pointer hover:bg-accent">
                    <RadioGroupItem value={v} /> {l}
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div>
              <Label className="text-sm mb-2 block">每週運動頻率</Label>
              <RadioGroup value={answers.exerciseFrequency} onValueChange={v => setAnswers({ ...answers, exerciseFrequency: v })} className="grid grid-cols-2 gap-2">
                {[["none", "不運動"], ["1_2_times", "1-2 次"], ["3_4_times", "3-4 次"], ["daily", "每天"]].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 text-sm p-2 rounded border border-border cursor-pointer hover:bg-accent">
                    <RadioGroupItem value={v} /> {l}
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div>
              <Label className="text-sm mb-2 block">每日日曬時間</Label>
              <RadioGroup value={answers.sunExposure} onValueChange={v => setAnswers({ ...answers, sunExposure: v })} className="grid grid-cols-3 gap-2">
                {[["less_15min", "少於 15 分鐘"], ["15_30min", "15-30 分鐘"], ["more_30min", "30 分鐘以上"]].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 text-sm p-2 rounded border border-border cursor-pointer hover:bg-accent">
                    <RadioGroupItem value={v} /> {l}
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Checkbox checked={answers.smoking} onCheckedChange={v => setAnswers({ ...answers, smoking: !!v })} />
                  吸煙
                </label>
              </div>
              <div>
                <Label className="text-sm mb-2 block">飲酒習慣</Label>
                <RadioGroup value={answers.alcohol} onValueChange={v => setAnswers({ ...answers, alcohol: v })}>
                  {[["none", "不飲酒"], ["occasional", "偶爾"], ["regular", "經常"], ["heavy", "大量"]].map(([v, l]) => (
                    <label key={v} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <RadioGroupItem value={v} /> {l}
                    </label>
                  ))}
                </RadioGroup>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Medical */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold mb-1">醫療與用藥</h2>
              <p className="text-sm text-muted-foreground">這些資訊幫助我們避開潛在衝突</p>
            </div>

            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-4">
                <Label className="text-sm font-semibold mb-2 block">是否正在使用 GLP-1 藥物？</Label>
                <p className="text-xs text-muted-foreground mb-3">如 Ozempic / Wegovy / Mounjaro 等</p>
                <RadioGroup value={answers.isUsingGlp1 ? "yes" : "no"} onValueChange={v => setAnswers({ ...answers, isUsingGlp1: v === "yes" })} className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="yes" data-testid="radio-glp1-yes" /> 是
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <RadioGroupItem value="no" data-testid="radio-glp1-no" /> 否
                  </label>
                </RadioGroup>

                {answers.isUsingGlp1 && (
                  <div className="mt-4 space-y-3">
                    <Input
                      placeholder="藥物名稱（如 Ozempic）"
                      value={answers.glp1Details.medication}
                      onChange={e => setAnswers({ ...answers, glp1Details: { ...answers.glp1Details, medication: e.target.value } })}
                    />
                    <Input
                      placeholder="使用時間（如 3 個月）"
                      value={answers.glp1Details.duration}
                      onChange={e => setAnswers({ ...answers, glp1Details: { ...answers.glp1Details, duration: e.target.value } })}
                    />
                    <Label className="text-xs block">副作用（可多選）</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {GLP1_SIDE_EFFECTS.map(s => (
                        <label key={s.value} className="flex items-center gap-2 text-xs cursor-pointer">
                          <Checkbox
                            checked={answers.glp1Details.sideEffects.includes(s.value)}
                            onCheckedChange={() => setAnswers({
                              ...answers,
                              glp1Details: {
                                ...answers.glp1Details,
                                sideEffects: toggleArrayItem(answers.glp1Details.sideEffects, s.value),
                              },
                            })}
                          />
                          {s.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div>
              <Label className="text-sm mb-2 block">已知健康狀況（可多選）</Label>
              <div className="grid grid-cols-2 gap-2">
                {MEDICAL_CONDITIONS.map(c => (
                  <label key={c.value} className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={answers.medicalConditions.includes(c.value)}
                      onCheckedChange={() => setAnswers({ ...answers, medicalConditions: toggleArrayItem(answers.medicalConditions, c.value) })}
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm">目前服用的處方藥物（如有）</Label>
              <Input
                placeholder="如：降血壓藥、降血糖藥..."
                value={answers.currentMedications}
                onChange={e => setAnswers({ ...answers, currentMedications: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>
        )}

        {/* Step 5: Supplements & Final */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold mb-1">現有補充劑與補充資訊</h2>
              <p className="text-sm text-muted-foreground">最後幾個問題，幫助我們完善你的配方</p>
            </div>

            <div>
              <Label className="text-sm mb-2 block">目前是否有在服用補充劑？</Label>
              <RadioGroup value={answers.currentlyTakingSupplements ? "yes" : "no"} onValueChange={v => setAnswers({ ...answers, currentlyTakingSupplements: v === "yes" })} className="flex gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <RadioGroupItem value="yes" /> 是
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <RadioGroupItem value="no" /> 否
                </label>
              </RadioGroup>
            </div>

            {answers.currentlyTakingSupplements && (
              <div>
                <Label className="text-sm">正在服用的補充劑</Label>
                <Textarea
                  placeholder="請列出你正在服用的補充劑，如：維他命 C, 魚油, 鎂..."
                  value={answers.currentSupplements.join(", ")}
                  onChange={e => setAnswers({ ...answers, currentSupplements: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })}
                  className="mt-1"
                />
              </div>
            )}

            <div>
              <Label className="text-sm">還有什麼你覺得我們在配方前必須知道的事？</Label>
              <Textarea
                placeholder="任何其他健康相關資訊..."
                value={answers.additionalContext}
                onChange={e => setAnswers({ ...answers, additionalContext: e.target.value })}
                className="mt-1"
                data-testid="textarea-additional"
              />
            </div>

            {/* Summary */}
            <Card className="bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">問卷摘要</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1">
                <p>年齡 {answers.age} 歲 · {answers.sex === "male" ? "男" : answers.sex === "female" ? "女" : "其他"} · {answers.heightCm}cm / {answers.weightKg}kg</p>
                <p>健康目標：{answers.healthGoals.map(g => HEALTH_GOALS.find(h => h.value === g)?.label).join("、") || "未選擇"}</p>
                <p>壓力 {answers.stressLevel}/5 · GLP-1：{answers.isUsingGlp1 ? "是" : "否"}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={() => step > 1 ? setStep(step - 1) : setLocation("/")}
            className="gap-1"
            data-testid="button-prev"
          >
            <ArrowLeft className="w-4 h-4" /> {step > 1 ? "上一步" : "返回首頁"}
          </Button>

          {step < TOTAL_STEPS ? (
            <Button onClick={() => setStep(step + 1)} className="gap-1" data-testid="button-next">
              下一步 <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting} className="gap-1" data-testid="button-submit">
              {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> AI 分析中...</> : "生成我的配方"}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
