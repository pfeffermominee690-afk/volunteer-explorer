import { Edit3, ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ImagePicker } from "../components/ImagePicker";
import { LinkEditor } from "../components/LinkEditor";
import { Modal } from "../components/Modal";
import { Button, EmptyState, Field, Rating, Tag, TextArea, TextInput } from "../components/ui";
import { ImageItem, Major, Persona, SyncState } from "../lib/types";
import { clampRating, makeId } from "../lib/utils";

const createPersona = (): Persona => ({
  id: makeId(),
  name: "",
  envyReason: "",
  abilities: "",
  relatedMajorIds: [],
  education: "",
  difficulty: "",
  willingness: 3,
  notes: "",
  links: [],
  images: [],
  createdAt: new Date().toISOString(),
});

type Props = {
  personas: Persona[];
  majors: Major[];
  syncState?: SyncState;
  onSavePersona: (persona: Persona) => Promise<void> | void;
  onDeletePersona: (persona: Persona) => Promise<void> | void;
  onUploadPersonaImages?: (personaId: string, files: File[]) => Promise<void>;
  onDeletePersonaImage?: (image: ImageItem) => Promise<void>;
};

function PersonaForm({
  initial,
  majors,
  onSave,
  onCancel,
  onUploadPersonaImages,
  onDeletePersonaImage,
}: {
  initial: Persona;
  majors: Major[];
  onSave: (persona: Persona) => Promise<void> | void;
  onCancel: () => void;
  onUploadPersonaImages?: (personaId: string, files: File[]) => Promise<void>;
  onDeletePersonaImage?: (image: ImageItem) => Promise<void>;
}) {
  const [persona, setPersona] = useState(initial);
  const [saving, setSaving] = useState(false);
  const patch = (value: Partial<Persona>) => setPersona((current) => ({ ...current, ...value }));
  const toggleMajor = (id: string) =>
    patch({
      relatedMajorIds: persona.relatedMajorIds.includes(id) ? persona.relatedMajorIds.filter((item) => item !== id) : [...persona.relatedMajorIds, id],
    });

  return (
    <form
      className="grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          await onSave({ ...persona, name: persona.name.trim() || "未命名人物/职业", willingness: clampRating(persona.willingness) });
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="人物/职业名称">
          <TextInput value={persona.name} onChange={(value) => patch({ name: value })} placeholder="例如：检察官、心理咨询师、博物馆策展人、财经记者" />
        </Field>
        <Field label="学历要求">
          <TextInput value={persona.education} onChange={(value) => patch({ education: value })} placeholder="本科够吗？是否需要硕士、法考、教师资格证等？" />
        </Field>
        <Field label="我为什么羡慕">
          <TextArea value={persona.envyReason} onChange={(value) => patch({ envyReason: value })} placeholder="她的生活方式、社会价值、表达能力、自由度，哪里打动你？" />
        </Field>
        <Field label="需要的能力">
          <TextArea value={persona.abilities} onChange={(value) => patch({ abilities: value })} placeholder="写作、沟通、逻辑、外语、研究、抗压、人际协调..." />
        </Field>
        <Field label="现实难度">
          <TextArea value={persona.difficulty} onChange={(value) => patch({ difficulty: value })} placeholder="竞争、考试、收入、地域限制、成长周期等现实因素" />
        </Field>
        <Field label="备注">
          <TextArea value={persona.notes} onChange={(value) => patch({ notes: value })} placeholder="访谈摘录、视频感受、需要继续查的问题..." />
        </Field>
        <Field label="我愿意付出的程度">
          <Rating value={persona.willingness} onChange={(value) => patch({ willingness: value })} />
        </Field>
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium text-slate-700">可能对应专业</span>
        {majors.length ? (
          <div className="flex flex-wrap gap-2">
            {majors.map((major) => (
              <button
                type="button"
                key={major.id}
                onClick={() => toggleMajor(major.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition ${
                  persona.relatedMajorIds.includes(major.id) ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-600 ring-slate-200 hover:bg-teal-50"
                }`}
              >
                {major.name}
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">先在专业探索页添加专业，再回来关联。</p>
        )}
      </div>
      <LinkEditor links={persona.links} onChange={(links) => patch({ links })} />
      <ImagePicker
        images={persona.images}
        onChange={(images) => patch({ images })}
        onUploadFiles={onUploadPersonaImages ? (files) => onUploadPersonaImages(persona.id, files) : undefined}
        onDeleteImage={onDeletePersonaImage}
      />
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "保存中..." : "保存人物"}
        </Button>
      </div>
    </form>
  );
}

export function PersonasPage({ personas, majors, syncState = "guest", onSavePersona, onDeletePersona, onUploadPersonaImages, onDeletePersonaImage }: Props) {
  const [editing, setEditing] = useState<Persona | null>(null);
  const [query, setQuery] = useState("");
  const majorName = (id: string) => majors.find((major) => major.id === id)?.name ?? "已删除专业";
  const visiblePersonas = useMemo(
    () =>
      [...personas]
        .filter((persona) =>
          [persona.name, persona.envyReason, persona.abilities, persona.education, persona.difficulty, persona.notes, persona.relatedMajorIds.map(majorName).join(" ")]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort((a, b) => b.willingness - a.willingness),
    [personas, query, majors],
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
          <h1 className="text-2xl font-semibold text-slate-900">人物探索</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">职业不是抽象名词。看见具体的人，才更容易判断自己愿不愿意走那条路。</p>
          <p className={`mt-2 text-sm ${syncState === "error" ? "text-rose-600" : "text-teal-700"}`}>{syncLabel}</p>
        </div>
        <Button onClick={() => setEditing(createPersona())}>
          <Plus className="size-4" />
          新增人物/职业
        </Button>
      </section>

      <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="size-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索人物、职业、能力、学历要求或关联专业"
            className="min-h-8 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
      </section>

      {visiblePersonas.length ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visiblePersonas.map((persona) => (
            <article key={persona.id} className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
              {persona.images[0] ? <img src={persona.images[0].dataUrl} alt={persona.name} className="mb-4 aspect-[16/9] w-full rounded-md object-cover" /> : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{persona.name}</h2>
                  <p className="mt-1 text-sm text-amber-700">愿意付出 {persona.willingness}/5</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="quiet" className="px-2" onClick={() => setEditing(persona)}>
                    <Edit3 className="size-4" />
                  </Button>
                  <Button variant="quiet" className="px-2 text-rose-600" onClick={() => onDeletePersona(persona)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {persona.relatedMajorIds.map((id) => (
                  <Tag key={id} tone="teal">
                    {majorName(id)}
                  </Tag>
                ))}
              </div>
              <dl className="mt-4 grid gap-3 text-sm">
                <div>
                  <dt className="font-medium text-slate-700">我为什么羡慕</dt>
                  <dd className="mt-1 text-slate-500">{persona.envyReason || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">需要的能力</dt>
                  <dd className="mt-1 text-slate-500">{persona.abilities || "待补充"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">现实难度</dt>
                  <dd className="mt-1 text-slate-500">{persona.difficulty || "待补充"}</dd>
                </div>
              </dl>
              {persona.links.length ? (
                <div className="mt-4 grid gap-2">
                  {persona.links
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
        <EmptyState title="还没有人物或职业卡片" body="可以从一个你刷到后停下来看的职业开始。" />
      )}

      {editing ? (
        <Modal title={personas.some((item) => item.id === editing.id) ? "编辑人物/职业" : "新增人物/职业"} onClose={() => setEditing(null)}>
          <PersonaForm
            initial={editing}
            majors={majors}
            onSave={async (persona) => {
              await onSavePersona(persona);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
            onUploadPersonaImages={onUploadPersonaImages}
            onDeletePersonaImage={onDeletePersonaImage}
          />
        </Modal>
      ) : null}
    </div>
  );
}
