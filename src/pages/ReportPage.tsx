import { Clipboard, Download, Link2, Link2Off } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, EmptyState, Tag } from "../components/ui";
import { ExplorerData } from "../lib/types";
import { supabase } from "../lib/supabase";
import { countByRisk, exportJson } from "../lib/utils";
import { closeShareReport, createShareReport, getActiveShareReport } from "../services/shareService";
import { Database } from "../lib/database.types";

type Props = {
  data: ExplorerData;
  userId?: string;
};

type ShareReport = Database["public"]["Tables"]["share_reports"]["Row"];

export function ReportPage({ data, userId }: Props) {
  const [copied, setCopied] = useState(false);
  const [shareReport, setShareReport] = useState<ShareReport | null>(null);
  const [shareMessage, setShareMessage] = useState("");
  const [sharing, setSharing] = useState(false);
  const topCities = [...data.cities].sort((a, b) => b.interest - a.interest).slice(0, 5);
  const topMajors = [...data.majors].sort((a, b) => b.interest - a.interest).slice(0, 5);
  const topPersonas = [...data.personas].sort((a, b) => b.willingness - a.willingness).slice(0, 5);
  const riskCount = countByRisk(data.choices);
  const riskItems = data.choices.filter((choice) => choice.willing === "不愿意" || choice.riskTag === "冲" || !choice.score2025 || !choice.rank2025);

  const reportText = useMemo(() => {
    const lines = [
      "高考志愿探索报告",
      `生成时间：${new Date().toLocaleString("zh-CN")}`,
      "",
      "最喜欢的城市：",
      ...(topCities.length ? topCities.map((city, index) => `${index + 1}. ${city.name}（兴趣 ${city.interest}/5）${city.reasons ? ` - ${city.reasons}` : ""}`) : ["暂无"]),
      "",
      "最喜欢的专业：",
      ...(topMajors.length ? topMajors.map((major, index) => `${index + 1}. ${major.name}（兴趣 ${major.interest}/5）${major.risk ? ` - 风险：${major.risk}` : ""}`) : ["暂无"]),
      "",
      "最想成为的人物或职业：",
      ...(topPersonas.length ? topPersonas.map((persona, index) => `${index + 1}. ${persona.name}（愿意付出 ${persona.willingness}/5）${persona.envyReason ? ` - ${persona.envyReason}` : ""}`) : ["暂无"]),
      "",
      `志愿候选池数量：${data.choices.length}`,
      `冲稳保垫数量：冲 ${riskCount.冲}，稳 ${riskCount.稳}，保 ${riskCount.保}，垫 ${riskCount.垫}`,
      "",
      "风险项：",
      ...(riskItems.length
        ? riskItems.map((choice) => {
            const reasons = [
              choice.riskTag === "冲" ? "冲刺风险" : "",
              choice.willing === "不愿意" ? "不愿意被录取" : "",
              !choice.score2025 || !choice.rank2025 ? "2025 数据未补齐" : "",
            ].filter(Boolean);
            return `- ${choice.school} ${choice.major}：${reasons.join("、")}`;
          })
        : ["暂无明显风险项"]),
    ];
    return lines.join("\n");
  }, [data.choices.length, riskCount.保, riskCount.冲, riskCount.垫, riskCount.稳, riskItems, topCities, topMajors, topPersonas]);

  const copyReport = async () => {
    await navigator.clipboard.writeText(reportText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const shareUrl = shareReport ? `${window.location.origin}/share/${shareReport.share_token}` : "";

  useEffect(() => {
    const loadShare = async () => {
      if (!supabase || !userId) return;
      try {
        setShareReport(await getActiveShareReport(supabase, userId));
      } catch {
        setShareMessage("分享状态加载失败，请稍后重试");
      }
    };
    loadShare();
  }, [userId]);

  const generateShareLink = async () => {
    if (!supabase || !userId) {
      setShareMessage("请先登录账号，再生成可跨电脑访问的分享链接。");
      return;
    }
    setSharing(true);
    try {
      const report = shareReport ?? (await createShareReport(supabase, userId));
      setShareReport(report);
      await navigator.clipboard.writeText(`${window.location.origin}/share/${report.share_token}`);
      setShareMessage("分享链接已生成并复制");
    } catch {
      setShareMessage("分享链接生成失败，请稍后重试");
    } finally {
      setSharing(false);
      window.setTimeout(() => setShareMessage(""), 2400);
    }
  };

  const closeShareLink = async () => {
    if (!supabase || !shareReport) return;
    setSharing(true);
    try {
      await closeShareReport(supabase, shareReport.id);
      setShareReport(null);
      setShareMessage("分享链接已关闭");
    } catch {
      setShareMessage("关闭分享链接失败，请稍后重试");
    } finally {
      setSharing(false);
      window.setTimeout(() => setShareMessage(""), 2400);
    }
  };

  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">报告</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">把目前的偏好、候选池和风险点汇总出来，适合拿去和家人、老师一起讨论。</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={copyReport}>
            <Clipboard className="size-4" />
            {copied ? "已复制" : "复制报告文本"}
          </Button>
          <Button variant="secondary" onClick={generateShareLink} disabled={sharing}>
            <Link2 className="size-4" />
            {shareReport ? "复制分享链接" : "生成分享链接"}
          </Button>
          {shareReport ? (
            <Button variant="danger" onClick={closeShareLink} disabled={sharing}>
              <Link2Off className="size-4" />
              关闭分享
            </Button>
          ) : null}
          <Button onClick={() => exportJson(data)}>
            <Download className="size-4" />
            导出 JSON 备份
          </Button>
        </div>
      </section>

      {shareReport || shareMessage ? (
        <section className="rounded-lg bg-white p-4 text-sm shadow-sm ring-1 ring-slate-100">
          {shareUrl ? (
            <div className="grid gap-2">
              <span className="font-medium text-slate-700">当前分享链接</span>
              <a href={shareUrl} target="_blank" rel="noreferrer" className="break-all text-teal-700 hover:text-teal-900">
                {shareUrl}
              </a>
              <span className="text-slate-500">家人打开这个链接可以只读查看报告，不能编辑任何数据。</span>
            </div>
          ) : null}
          {shareMessage ? <p className="mt-2 text-teal-700">{shareMessage}</p> : null}
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-4">
        {(["冲", "稳", "保", "垫"] as const).map((risk) => (
          <div key={risk} className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <p className="text-sm text-slate-500">{risk}志愿</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{riskCount[risk]}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <SummaryCard title="最喜欢的5个城市" items={topCities.map((city) => `${city.name} · ${city.interest}/5`)} />
        <SummaryCard title="最喜欢的5个专业" items={topMajors.map((major) => `${major.name} · ${major.interest}/5`)} />
        <SummaryCard title="最想成为的5类人或职业" items={topPersonas.map((persona) => `${persona.name} · ${persona.willingness}/5`)} />
      </section>

      <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">风险项列表</h2>
          <Tag tone={riskItems.length ? "rose" : "teal"}>{riskItems.length} 项</Tag>
        </div>
        {riskItems.length ? (
          <div className="mt-4 grid gap-3">
            {riskItems.map((choice) => (
              <div key={choice.id} className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {choice.school} {choice.major}：
                {[
                  choice.riskTag === "冲" ? "冲刺风险" : "",
                  choice.willing === "不愿意" ? "不愿意被录取" : "",
                  !choice.score2025 || !choice.rank2025 ? "2025 数据未补齐" : "",
                ]
                  .filter(Boolean)
                  .join("、")}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="暂时没有明显风险项" body="继续补齐分数、位次、招生人数和是否愿意被录取，会让报告更可靠。" />
        )}
      </section>

      <section className="rounded-lg bg-slate-950 p-5 text-slate-50 shadow-sm">
        <h2 className="text-lg font-semibold">报告文本</h2>
        <pre className="mt-4 max-h-[460px] overflow-auto whitespace-pre-wrap rounded-md bg-slate-900 p-4 text-sm leading-6 text-slate-100">{reportText}</pre>
      </section>
    </div>
  );
}

function SummaryCard({ title, items }: { title: string; items: string[] }) {
  return (
    <article className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {items.length ? (
        <ol className="mt-4 grid gap-3">
          {items.map((item, index) => (
            <li key={item} className="flex items-center gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal-100 text-xs font-semibold text-teal-800">{index + 1}</span>
              {item}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-slate-500">暂无数据</p>
      )}
    </article>
  );
}
