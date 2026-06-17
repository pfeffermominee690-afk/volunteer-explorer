import { ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, Tag } from "../components/ui";
import { supabase } from "../lib/supabase";
import { getSharedReport, SharedReportPayload } from "../services/shareService";

type Props = {
  token: string;
};

const text = (record: Record<string, unknown>, key: string) => (typeof record[key] === "string" ? String(record[key]) : "");
const number = (record: Record<string, unknown>, key: string) => (typeof record[key] === "number" ? Number(record[key]) : 0);

export function SharePage({ token }: Props) {
  const [payload, setPayload] = useState<SharedReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!supabase) {
        setError("这个公开分享页需要先配置 Supabase 环境变量。");
        setLoading(false);
        return;
      }
      try {
        const result = await getSharedReport(supabase, token);
        if (!result) setError("分享链接不存在、已关闭或已过期。");
        setPayload(result);
      } catch {
        setError("分享报告加载失败，请稍后再试。");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const report = useMemo(() => {
    if (!payload) return null;
    const cities = [...payload.cities].sort((a, b) => number(b, "interest_score") - number(a, "interest_score")).slice(0, 5);
    const majors = [...payload.majors].sort((a, b) => number(b, "interest_score") - number(a, "interest_score")).slice(0, 5);
    const roleModels = [...payload.role_models].sort((a, b) => number(b, "willingness_score") - number(a, "willingness_score")).slice(0, 5);
    const options = payload.volunteer_options;
    const riskCount = options.reduce<Record<string, number>>(
      (acc, option) => {
        const risk = text(option, "risk_label") || "未分类";
        acc[risk] = (acc[risk] ?? 0) + 1;
        return acc;
      },
      { 冲: 0, 稳: 0, 保: 0, 垫: 0, 未分类: 0 },
    );
    const risks = options.filter(
      (option) =>
        text(option, "risk_label") === "冲" ||
        text(option, "willing_to_accept") === "不愿意" ||
        !number(option, "min_score_2025") ||
        !number(option, "min_rank_2025"),
    );
    return { cities, majors, roleModels, options, riskCount, risks };
  }, [payload]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f8f5] px-4">
        <div className="flex items-center gap-3 rounded-lg bg-white px-5 py-4 text-sm text-slate-600 shadow-sm ring-1 ring-slate-100">
          <Loader2 className="size-4 animate-spin text-teal-700" />
          正在加载分享报告...
        </div>
      </div>
    );
  }

  if (error || !payload || !report) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f8f5] px-4">
        <EmptyState title="无法查看分享报告" body={error || "分享链接不可用。"} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-6">
        <section className="overflow-hidden rounded-lg bg-slate-950 text-white shadow-sm">
          <div
            className="bg-cover bg-center px-6 py-12 sm:px-8"
            style={{
              backgroundImage:
                'linear-gradient(135deg, rgba(13,148,136,0.42), rgba(15,23,42,0.72)), url("/city-scenes/shanghai-hero.jpg")',
            }}
          >
            <Tag tone="teal">只读分享报告</Tag>
            <h1 className="mt-5 max-w-3xl text-3xl font-semibold sm:text-4xl">{payload.share.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200">这是一份当前志愿探索进度快照，适合家人一起讨论偏好、风险和下一步要补齐的信息。</p>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-5">
          {["冲", "稳", "保", "垫", "未分类"].map((risk) => (
            <div key={risk} className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <p className="text-sm text-slate-500">{risk}志愿</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{report.riskCount[risk] ?? 0}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <SharedList title="最喜欢的城市" items={report.cities.map((city) => `${text(city, "name")} · ${number(city, "interest_score")}/5`)} />
          <SharedList title="最喜欢的专业" items={report.majors.map((major) => `${text(major, "name")} · ${number(major, "interest_score")}/5`)} />
          <SharedList title="人物/职业探索" items={report.roleModels.map((role) => `${text(role, "title")} · ${number(role, "willingness_score")}/5`)} />
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">志愿候选池统计</h2>
            <Tag tone="teal">{report.options.length} 个候选项</Tag>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {report.options.slice(0, 8).map((option) => (
              <div key={text(option, "id")} className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{text(option, "university")}</span>
                  <Tag tone={text(option, "risk_label") === "冲" ? "rose" : "teal"}>{text(option, "risk_label") || "未分类"}</Tag>
                </div>
                <p className="mt-1 text-slate-600">{text(option, "major") || "专业待补充"} · {text(option, "city") || "城市待补充"}</p>
                {text(option, "admission_rules_url") ? (
                  <a href={text(option, "admission_rules_url")} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-teal-700">
                    <ExternalLink className="size-3.5" />
                    招生章程
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">风险提醒</h2>
            <Tag tone={report.risks.length ? "rose" : "teal"}>{report.risks.length} 项</Tag>
          </div>
          {report.risks.length ? (
            <div className="mt-4 grid gap-3">
              {report.risks.map((option) => (
                <div key={text(option, "id")} className="flex gap-3 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {text(option, "university")} {text(option, "major")}：
                    {[
                      text(option, "risk_label") === "冲" ? "冲刺风险" : "",
                      text(option, "willing_to_accept") === "不愿意" ? "不愿意被录取" : "",
                      !number(option, "min_score_2025") || !number(option, "min_rank_2025") ? "2025 数据未补齐" : "",
                    ]
                      .filter(Boolean)
                      .join("、")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">暂时没有明显风险项。</p>
          )}
        </section>
      </div>
    </main>
  );
}

function SharedList({ title, items }: { title: string; items: string[] }) {
  return (
    <article className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {items.length ? (
        <ol className="mt-4 grid gap-3">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-center gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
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
