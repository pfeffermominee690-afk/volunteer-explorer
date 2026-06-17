import { Download, Edit3, ExternalLink, Filter, Plus, Search, Trash2, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { ImagePicker } from "../components/ImagePicker";
import { LinkEditor } from "../components/LinkEditor";
import { Modal } from "../components/Modal";
import { Button, EmptyState, Field, Rating, Tag, TextArea, TextInput } from "../components/ui";
import { riskOptions } from "../lib/constants";
import { ChoiceRisk, ImageItem, SyncState, VolunteerChoice, YesNo } from "../lib/types";
import { choicesToCsv, clampRating, downloadTextFile, makeId } from "../lib/utils";

const createChoice = (): VolunteerChoice => ({
  id: makeId(),
  school: "",
  major: "",
  city: "",
  schoolLevel: "",
  score2023: "",
  rank2023: "",
  score2024: "",
  rank2024: "",
  score2025: "",
  rank2025: "",
  seats2026: "",
  tuition: "",
  campus: "",
  admissionLink: "",
  liking: 3,
  riskTag: "未分类",
  willing: "勉强接受",
  notes: "",
  links: [],
  images: [],
  createdAt: new Date().toISOString(),
});

type Props = {
  choices: VolunteerChoice[];
  syncState?: SyncState;
  onSaveChoice: (choice: VolunteerChoice) => Promise<void> | void;
  onDeleteChoice: (choice: VolunteerChoice) => Promise<void> | void;
  onUploadChoiceImages?: (choiceId: string, files: File[]) => Promise<void>;
  onDeleteChoiceImage?: (image: ImageItem) => Promise<void>;
};

function RiskTag({ risk }: { risk: ChoiceRisk }) {
  const tone = risk === "冲" ? "rose" : risk === "稳" ? "teal" : risk === "保" || risk === "垫" ? "amber" : "slate";
  return <Tag tone={tone}>{risk}</Tag>;
}

function ChoiceForm({
  initial,
  onSave,
  onCancel,
  onUploadChoiceImages,
  onDeleteChoiceImage,
}: {
  initial: VolunteerChoice;
  onSave: (choice: VolunteerChoice) => Promise<void> | void;
  onCancel: () => void;
  onUploadChoiceImages?: (choiceId: string, files: File[]) => Promise<void>;
  onDeleteChoiceImage?: (image: ImageItem) => Promise<void>;
}) {
  const [choice, setChoice] = useState(initial);
  const [saving, setSaving] = useState(false);
  const patch = (value: Partial<VolunteerChoice>) => setChoice((current) => ({ ...current, ...value }));

  return (
    <form
      className="grid gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          await onSave({
            ...choice,
            school: choice.school.trim() || "未命名学校",
            major: choice.major.trim() || "未命名专业",
            liking: clampRating(choice.liking),
          });
        } finally {
          setSaving(false);
        }
      }}
    >
      <section className="grid gap-4 md:grid-cols-2">
        <Field label="学校">
          <TextInput value={choice.school} onChange={(value) => patch({ school: value })} placeholder="例如：西南政法大学、重庆师范大学" />
        </Field>
        <Field label="专业/专业类">
          <TextInput value={choice.major} onChange={(value) => patch({ major: value })} placeholder="例如：法学、新闻传播学类、汉语言文学" />
        </Field>
        <Field label="城市">
          <TextInput value={choice.city} onChange={(value) => patch({ city: value })} placeholder="学校所在城市，例如：重庆、成都、上海" />
        </Field>
        <Field label="学校层次">
          <TextInput value={choice.schoolLevel} onChange={(value) => patch({ schoolLevel: value })} placeholder="双一流、省重点、公办本科、民办本科等" />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Field label="2023最低分">
          <TextInput value={choice.score2023} onChange={(value) => patch({ score2023: value })} placeholder="例如：586" />
        </Field>
        <Field label="2023最低位次">
          <TextInput value={choice.rank2023} onChange={(value) => patch({ rank2023: value })} placeholder="例如：8723" />
        </Field>
        <Field label="2024最低分">
          <TextInput value={choice.score2024} onChange={(value) => patch({ score2024: value })} placeholder="例如：590" />
        </Field>
        <Field label="2024最低位次">
          <TextInput value={choice.rank2024} onChange={(value) => patch({ rank2024: value })} placeholder="对照重庆历史类位次" />
        </Field>
        <Field label="2025最低分">
          <TextInput value={choice.score2025} onChange={(value) => patch({ score2025: value })} placeholder="等官方数据出来后补充" />
        </Field>
        <Field label="2025最低位次">
          <TextInput value={choice.rank2025} onChange={(value) => patch({ rank2025: value })} placeholder="等官方数据出来后补充" />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="2026招生人数">
          <TextInput value={choice.seats2026} onChange={(value) => patch({ seats2026: value })} placeholder="计划人数，少于往年要标记风险" />
        </Field>
        <Field label="学费">
          <TextInput value={choice.tuition} onChange={(value) => patch({ tuition: value })} placeholder="例如：4500/年，或中外合作具体费用" />
        </Field>
        <Field label="校区">
          <TextInput value={choice.campus} onChange={(value) => patch({ campus: value })} placeholder="确认是否在主校区，是否偏远" />
        </Field>
        <Field label="招生章程链接">
          <TextInput value={choice.admissionLink} onChange={(value) => patch({ admissionLink: value })} placeholder="粘贴学校招生章程或专业目录链接" />
        </Field>
        <Field label="喜欢程度">
          <Rating value={choice.liking} onChange={(value) => patch({ liking: value })} />
        </Field>
        <Field label="风险标签">
          <select
            value={choice.riskTag}
            onChange={(event) => patch({ riskTag: event.target.value as ChoiceRisk })}
            className="min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
          >
            {riskOptions.map((risk) => (
              <option key={risk} value={risk}>
                {risk}
              </option>
            ))}
          </select>
        </Field>
        <Field label="是否愿意被录取">
          <select
            value={choice.willing}
            onChange={(event) => patch({ willing: event.target.value as YesNo })}
            className="min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
          >
            {["愿意", "勉强接受", "不愿意"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </section>

      {choice.willing === "不愿意" ? (
        <div className="flex gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          这个志愿被标记为“不愿意被录取”。如果放进正式志愿表，可能带来很强的录取后悔风险。
        </div>
      ) : null}

      <Field label="备注">
        <TextArea value={choice.notes} onChange={(value) => patch({ notes: value })} placeholder="调剂风险、校区、宿舍、转专业、身体条件、家庭意见、自己的犹豫点..." />
      </Field>

      <LinkEditor links={choice.links} onChange={(links) => patch({ links })} />
      <ImagePicker
        images={choice.images}
        onChange={(images) => patch({ images })}
        onUploadFiles={onUploadChoiceImages ? (files) => onUploadChoiceImages(choice.id, files) : undefined}
        onDeleteImage={onDeleteChoiceImage}
      />

      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "保存中..." : "保存志愿"}
        </Button>
      </div>
    </form>
  );
}

export function ChoicesPage({ choices, syncState = "guest", onSaveChoice, onDeleteChoice, onUploadChoiceImages, onDeleteChoiceImage }: Props) {
  const [editing, setEditing] = useState<VolunteerChoice | null>(null);
  const [riskFilter, setRiskFilter] = useState<ChoiceRisk | "全部">("全部");
  const [query, setQuery] = useState("");

  const visibleChoices = useMemo(
    () =>
      [...choices]
        .filter((choice) => riskFilter === "全部" || choice.riskTag === riskFilter)
        .filter((choice) =>
          [choice.school, choice.major, choice.city, choice.schoolLevel, choice.notes, choice.riskTag]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort((a, b) => b.liking - a.liking),
    [choices, query, riskFilter],
  );

  const syncLabel =
    syncState === "synced"
      ? "已同步到云端"
      : syncState === "saving"
        ? "正在同步..."
        : syncState === "error"
          ? "同步失败，请稍后重试"
          : syncState === "guest"
            ? "游客模式：只保存在本机"
            : "云同步就绪";

  const exportCsv = () => {
    downloadTextFile(`志愿候选池-${new Date().toISOString().slice(0, 10)}.csv`, `\ufeff${choicesToCsv(choices)}`, "text/csv;charset=utf-8");
  };

  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">志愿候选池</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">一个志愿就是一个学校 + 一个专业/专业类。先广泛收集，再逐步筛掉不愿意承受的风险。</p>
          <p className={`mt-2 text-sm ${syncState === "error" ? "text-rose-600" : "text-teal-700"}`}>{syncLabel}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={exportCsv} disabled={!choices.length}>
            <Download className="size-4" />
            导出 CSV
          </Button>
          <Button onClick={() => setEditing(createChoice())}>
            <Plus className="size-4" />
            新增志愿
          </Button>
        </div>
      </section>

      <section className="grid gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="size-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索学校、专业、城市、层次或备注"
            className="min-h-8 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="size-4 text-teal-700" />
          {(["全部", ...riskOptions] as const).map((risk) => (
            <button
              key={risk}
              type="button"
              onClick={() => setRiskFilter(risk)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition ${
                riskFilter === risk ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-600 ring-slate-200 hover:bg-teal-50"
              }`}
            >
              {risk}
            </button>
          ))}
        </div>
      </section>

      {visibleChoices.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {visibleChoices.map((choice) => (
            <article key={choice.id} className={`rounded-lg bg-white p-5 shadow-sm ring-1 ${choice.willing === "不愿意" ? "ring-rose-200" : "ring-slate-100"}`}>
              {choice.images[0] ? <img src={choice.images[0].dataUrl} alt={choice.school} className="mb-4 aspect-[16/9] w-full rounded-md object-cover" /> : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{choice.school}</h2>
                    <RiskTag risk={choice.riskTag} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {choice.major} · {choice.city || "城市待补充"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="quiet" className="px-2" onClick={() => setEditing(choice)}>
                    <Edit3 className="size-4" />
                  </Button>
                  <Button variant="quiet" className="px-2 text-rose-600" onClick={() => onDeleteChoice(choice)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              {choice.willing === "不愿意" ? (
                <div className="mt-4 flex gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  不愿意被录取，正式填报前需要重点处理。
                </div>
              ) : null}

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                {[
                  ["2023", `${choice.score2023 || "-"} / ${choice.rank2023 || "-"}`],
                  ["2024", `${choice.score2024 || "-"} / ${choice.rank2024 || "-"}`],
                  ["2025", `${choice.score2025 || "-"} / ${choice.rank2025 || "-"}`],
                  ["喜欢程度", `${choice.liking}/5`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-slate-50 p-3">
                    <p className="text-slate-500">{label}</p>
                    <p className="mt-1 font-semibold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

              <dl className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-700">层次</dt>
                  <dd>{choice.schoolLevel || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">招生人数</dt>
                  <dd>{choice.seats2026 || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">学费</dt>
                  <dd>{choice.tuition || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">校区</dt>
                  <dd>{choice.campus || "待补充"}</dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-slate-500">{choice.notes || "还没有备注"}</p>

              <div className="mt-4 grid gap-2">
                {choice.admissionLink ? (
                  <a href={choice.admissionLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-900">
                    <ExternalLink className="size-4" />
                    招生章程
                  </a>
                ) : null}
                {choice.links
                  .filter((link) => link.url)
                  .map((link) => (
                    <a key={link.id} href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-900">
                      <ExternalLink className="size-4" />
                      {link.title || link.url}
                    </a>
                  ))}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState title="候选池还是空的" body="先加一个学校 + 专业组合。信息不完整也没关系，后面慢慢补齐。" />
      )}

      {editing ? (
        <Modal title={choices.some((item) => item.id === editing.id) ? "编辑志愿" : "新增志愿"} onClose={() => setEditing(null)}>
          <ChoiceForm
            initial={editing}
            onSave={async (choice) => {
              await onSaveChoice(choice);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
            onUploadChoiceImages={onUploadChoiceImages}
            onDeleteChoiceImage={onDeleteChoiceImage}
          />
        </Modal>
      ) : null}
    </div>
  );
}
