import { Edit3, ExternalLink, Filter, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ImagePicker } from "../components/ImagePicker";
import { LinkEditor } from "../components/LinkEditor";
import { Modal } from "../components/Modal";
import { Button, EmptyState, Field, Rating, Tag, TextArea, TextInput } from "../components/ui";
import { majorTagOptions } from "../lib/constants";
import { ImageItem, Major, SyncState } from "../lib/types";
import { clampRating, makeId } from "../lib/utils";

const createMajor = (): Major => ({
  id: makeId(),
  name: "",
  category: "",
  learning: "",
  courses: "",
  fitFor: "",
  notFitFor: "",
  careers: "",
  postgraduate: "",
  mathPressure: "",
  interest: 3,
  risk: "",
  tags: [],
  links: [],
  images: [],
  createdAt: new Date().toISOString(),
});

type Props = {
  majors: Major[];
  syncState?: SyncState;
  onSaveMajor: (major: Major) => Promise<void> | void;
  onDeleteMajor: (major: Major) => Promise<void> | void;
  onUploadMajorImages?: (majorId: string, files: File[]) => Promise<void>;
  onDeleteMajorImage?: (image: ImageItem) => Promise<void>;
};

function ToggleTag({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition ${
        active ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-600 ring-slate-200 hover:bg-teal-50"
      }`}
    >
      {children}
    </button>
  );
}

function MajorForm({
  initial,
  onSave,
  onCancel,
  onUploadMajorImages,
  onDeleteMajorImage,
}: {
  initial: Major;
  onSave: (major: Major) => Promise<void> | void;
  onCancel: () => void;
  onUploadMajorImages?: (majorId: string, files: File[]) => Promise<void>;
  onDeleteMajorImage?: (image: ImageItem) => Promise<void>;
}) {
  const [major, setMajor] = useState(initial);
  const [saving, setSaving] = useState(false);
  const patch = (value: Partial<Major>) => setMajor((current) => ({ ...current, ...value }));
  const toggleTag = (tag: string) => patch({ tags: major.tags.includes(tag) ? major.tags.filter((item) => item !== tag) : [...major.tags, tag] });

  return (
    <form
      className="grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          await onSave({ ...major, name: major.name.trim() || "未命名专业", interest: clampRating(major.interest) });
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="专业名称">
          <TextInput value={major.name} onChange={(value) => patch({ name: value })} placeholder="例如：法学、汉语言文学、会计学" />
        </Field>
        <Field label="专业大类">
          <TextInput value={major.category} onChange={(value) => patch({ category: value })} placeholder="例如：法学类、中国语言文学类、工商管理类" />
        </Field>
        <Field label="主要学习内容">
          <TextArea value={major.learning} onChange={(value) => patch({ learning: value })} placeholder="这个专业四年大概在学什么？偏理论、写作、数据、实验还是实践？" />
        </Field>
        <Field label="核心课程">
          <TextArea value={major.courses} onChange={(value) => patch({ courses: value })} placeholder="复制几门课程名，再写一句你是否感兴趣" />
        </Field>
        <Field label="适合的人">
          <TextArea value={major.fitFor} onChange={(value) => patch({ fitFor: value })} placeholder="例如：表达清楚、愿意阅读、能接受长期备考的人" />
        </Field>
        <Field label="不适合的人">
          <TextArea value={major.notFitFor} onChange={(value) => patch({ notFitFor: value })} placeholder="例如：讨厌背诵、抗拒数学、不能接受竞争压力的人" />
        </Field>
        <Field label="就业方向">
          <TextArea value={major.careers} onChange={(value) => patch({ careers: value })} placeholder="公务员、教师、企业岗位、律所、银行、互联网运营..." />
        </Field>
        <Field label="风险判断">
          <TextArea value={major.risk} onChange={(value) => patch({ risk: value })} placeholder="就业是否窄？是否卷学历？是否只是名字好听？" />
        </Field>
        <Field label="是否建议读研">
          <TextInput value={major.postgraduate} onChange={(value) => patch({ postgraduate: value })} placeholder="例如：强烈建议 / 可读可不读 / 不一定" />
        </Field>
        <Field label="数学压力">
          <TextInput value={major.mathPressure} onChange={(value) => patch({ mathPressure: value })} placeholder="例如：低 / 中 / 高，具体是哪类数学" />
        </Field>
        <Field label="兴趣分">
          <Rating value={major.interest} onChange={(value) => patch({ interest: value })} />
        </Field>
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium text-slate-700">标签</span>
        <div className="flex flex-wrap gap-2">
          {majorTagOptions.map((tag) => (
            <ToggleTag key={tag} active={major.tags.includes(tag)} onClick={() => toggleTag(tag)}>
              {tag}
            </ToggleTag>
          ))}
        </div>
      </div>
      <LinkEditor links={major.links} onChange={(links) => patch({ links })} />
      <ImagePicker
        images={major.images}
        onChange={(images) => patch({ images })}
        onUploadFiles={onUploadMajorImages ? (files) => onUploadMajorImages(major.id, files) : undefined}
        onDeleteImage={onDeleteMajorImage}
      />
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "保存中..." : "保存专业"}
        </Button>
      </div>
    </form>
  );
}

export function MajorsPage({ majors, syncState = "guest", onSaveMajor, onDeleteMajor, onUploadMajorImages, onDeleteMajorImage }: Props) {
  const [editing, setEditing] = useState<Major | null>(null);
  const [activeTag, setActiveTag] = useState("全部");
  const [minInterest, setMinInterest] = useState(1);
  const [query, setQuery] = useState("");

  const visibleMajors = useMemo(
    () =>
      [...majors]
        .filter((major) => major.interest >= minInterest)
        .filter((major) => activeTag === "全部" || major.tags.includes(activeTag))
        .filter((major) =>
          [major.name, major.category, major.learning, major.careers, major.risk, major.tags.join(" ")].join(" ").toLowerCase().includes(query.toLowerCase()),
        )
        .sort((a, b) => b.interest - a.interest),
    [activeTag, majors, minInterest, query],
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

  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">专业探索</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">把“听起来不错”拆开看：学什么、适合谁、未来通向哪里。</p>
          <p className={`mt-2 text-sm ${syncState === "error" ? "text-rose-600" : "text-teal-700"}`}>{syncLabel}</p>
        </div>
        <Button onClick={() => setEditing(createMajor())}>
          <Plus className="size-4" />
          新增专业
        </Button>
      </section>

      <section className="grid gap-3 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="size-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索专业、课程、就业方向或风险点"
            className="min-h-8 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="size-4 text-teal-700" />
          <ToggleTag active={activeTag === "全部"} onClick={() => setActiveTag("全部")}>
            全部
          </ToggleTag>
          {majorTagOptions.map((tag) => (
            <ToggleTag key={tag} active={activeTag === tag} onClick={() => setActiveTag(tag)}>
              {tag}
            </ToggleTag>
          ))}
          <label className="ml-auto flex items-center gap-3 text-sm text-slate-600">
            最低兴趣分
            <input type="range" min="1" max="5" value={minInterest} onChange={(event) => setMinInterest(Number(event.target.value))} className="accent-teal-700" />
            <span className="w-5 text-right">{minInterest}</span>
          </label>
        </div>
      </section>

      {visibleMajors.length ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleMajors.map((major) => (
            <article key={major.id} className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
              {major.images[0] ? <img src={major.images[0].dataUrl} alt={major.name} className="mb-4 aspect-[16/9] w-full rounded-md object-cover" /> : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{major.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{major.category || "未填写专业大类"} · 兴趣 {major.interest}/5</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="quiet" className="px-2" onClick={() => setEditing(major)}>
                    <Edit3 className="size-4" />
                  </Button>
                  <Button variant="quiet" className="px-2 text-rose-600" onClick={() => onDeleteMajor(major)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {major.tags.map((tag) => (
                  <Tag key={tag} tone={tag === "竞争激烈" || tag === "只是名字好听" ? "rose" : "teal"}>
                    {tag}
                  </Tag>
                ))}
              </div>
              <dl className="mt-4 grid gap-3 text-sm">
                <div>
                  <dt className="font-medium text-slate-700">主要学习内容</dt>
                  <dd className="mt-1 text-slate-500">{major.learning || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">就业方向</dt>
                  <dd className="mt-1 text-slate-500">{major.careers || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">风险判断</dt>
                  <dd className="mt-1 text-slate-500">{major.risk || "暂未发现明显风险"}</dd>
                </div>
              </dl>
              {major.links.length ? (
                <div className="mt-4 grid gap-2">
                  {major.links
                    .filter((link) => link.url)
                    .map((link) => (
                      <a key={link.id} href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-900">
                        <ExternalLink className="size-4" />
                        {link.title || link.url}
                      </a>
                    ))}
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ) : (
        <EmptyState title="还没有符合条件的专业" body="先新增一个专业，或者把筛选条件放宽一点。" />
      )}

      {editing ? (
        <Modal title={majors.some((item) => item.id === editing.id) ? "编辑专业" : "新增专业"} onClose={() => setEditing(null)}>
          <MajorForm
            initial={editing}
            onSave={async (major) => {
              await onSaveMajor(major);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
            onUploadMajorImages={onUploadMajorImages}
            onDeleteMajorImage={onDeleteMajorImage}
          />
        </Modal>
      ) : null}
    </div>
  );
}
