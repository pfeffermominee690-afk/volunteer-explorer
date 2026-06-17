import { Edit3, ExternalLink, Plus, Search, SortDesc, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ImagePicker } from "../components/ImagePicker";
import { LinkEditor } from "../components/LinkEditor";
import { Modal } from "../components/Modal";
import { Button, EmptyState, Field, Rating, Tag, TextArea, TextInput } from "../components/ui";
import { City, ImageItem, SyncState } from "../lib/types";
import { clampRating, joinTags, makeId, splitTags } from "../lib/utils";

const createCity = (): City => ({
  id: makeId(),
  name: "",
  reasons: "",
  worries: "",
  universities: "",
  interest: 3,
  tags: [],
  notes: "",
  links: [],
  images: [],
  createdAt: new Date().toISOString(),
});

type Props = {
  cities: City[];
  syncState?: SyncState;
  onSaveCity: (city: City) => Promise<void> | void;
  onDeleteCity: (city: City) => Promise<void> | void;
  onUploadCityImages?: (cityId: string, files: File[]) => Promise<void>;
  onDeleteCityImage?: (image: ImageItem) => Promise<void>;
};

function CityForm({
  initial,
  onSave,
  onCancel,
  onUploadCityImages,
  onDeleteCityImage,
}: {
  initial: City;
  onSave: (city: City) => Promise<void> | void;
  onCancel: () => void;
  onUploadCityImages?: (cityId: string, files: File[]) => Promise<void>;
  onDeleteCityImage?: (image: ImageItem) => Promise<void>;
}) {
  const [city, setCity] = useState(initial);
  const [tagText, setTagText] = useState(joinTags(initial.tags));
  const [saving, setSaving] = useState(false);
  const patch = (value: Partial<City>) => setCity((current) => ({ ...current, ...value }));

  return (
    <form
      className="grid gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          await onSave({ ...city, name: city.name.trim() || "未命名城市", interest: clampRating(city.interest), tags: splitTags(tagText) });
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="城市名称">
          <TextInput value={city.name} onChange={(value) => patch({ name: value })} placeholder="例如：上海、杭州、长沙、北京" />
        </Field>
        <Field label="代表大学">
          <TextInput value={city.universities} onChange={(value) => patch({ universities: value })} placeholder="写几个你会顺手查的大学" />
        </Field>
        <Field label="想去原因">
          <TextArea value={city.reasons} onChange={(value) => patch({ reasons: value })} placeholder="气候、距离、城市气质、实习机会、生活便利度..." />
        </Field>
        <Field label="担心点">
          <TextArea value={city.worries} onChange={(value) => patch({ worries: value })} placeholder="离家远吗？消费高吗？节奏会不会太快？" />
        </Field>
        <Field label="标签">
          <TextInput value={tagText} onChange={setTagText} placeholder="用逗号分隔：新一线，慢生活，离重庆近" />
        </Field>
        <Field label="兴趣分">
          <Rating value={city.interest} onChange={(value) => patch({ interest: value })} />
        </Field>
      </div>
      <Field label="备注">
        <TextArea value={city.notes} onChange={(value) => patch({ notes: value })} placeholder="查完之后的真实感受、和家人讨论后的变化、待确认信息..." />
      </Field>
      <LinkEditor links={city.links} onChange={(links) => patch({ links })} />
      <ImagePicker
        images={city.images}
        onChange={(images) => patch({ images })}
        onUploadFiles={
          onUploadCityImages
            ? async (files) => {
                await onUploadCityImages(city.id, files);
              }
            : undefined
        }
        onDeleteImage={onDeleteCityImage}
      />
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "保存中..." : "保存城市"}
        </Button>
      </div>
    </form>
  );
}

export function CitiesPage({ cities, syncState = "guest", onSaveCity, onDeleteCity, onUploadCityImages, onDeleteCityImage }: Props) {
  const [editing, setEditing] = useState<City | null>(null);
  const [sortByInterest, setSortByInterest] = useState(true);
  const [query, setQuery] = useState("");
  const visibleCities = useMemo(
    () =>
      (sortByInterest ? [...cities].sort((a, b) => b.interest - a.interest) : cities).filter((city) =>
        [city.name, city.reasons, city.worries, city.universities, city.tags.join(" ")].join(" ").toLowerCase().includes(query.toLowerCase()),
      ),
    [cities, query, sortByInterest],
  );

  const saveCity = async (city: City) => {
    await onSaveCity(city);
    setEditing(null);
  };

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
          <h1 className="text-2xl font-semibold text-slate-900">城市探索</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">先判断你愿不愿意在这里生活四年，再看学校名单会清楚很多。</p>
          <p className={`mt-2 text-sm ${syncState === "error" ? "text-rose-600" : "text-teal-700"}`}>{syncLabel}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setSortByInterest((value) => !value)}>
            <SortDesc className="size-4" />
            {sortByInterest ? "按添加顺序" : "按兴趣排序"}
          </Button>
          <Button onClick={() => setEditing(createCity())}>
            <Plus className="size-4" />
            新增城市
          </Button>
        </div>
      </section>

      <section className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="size-4 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索城市、大学、标签或担心点"
            className="min-h-8 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
      </section>

      {visibleCities.length ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleCities.map((city) => (
            <article key={city.id} className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-100">
              {city.images[0] ? <img src={city.images[0].dataUrl} alt={city.name} className="mb-4 aspect-[16/9] w-full rounded-md object-cover" /> : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{city.name}</h2>
                  <p className="mt-1 text-sm text-amber-700">兴趣 {city.interest}/5</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="quiet" className="px-2" onClick={() => setEditing(city)}>
                    <Edit3 className="size-4" />
                  </Button>
                  <Button variant="quiet" className="px-2 text-rose-600" onClick={() => onDeleteCity(city)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {city.tags.map((tag) => (
                  <Tag key={tag} tone="teal">
                    {tag}
                  </Tag>
                ))}
              </div>
              <dl className="mt-4 grid gap-3 text-sm">
                <div>
                  <dt className="font-medium text-slate-700">想去原因</dt>
                  <dd className="mt-1 text-slate-500">{city.reasons || "还没有写下心动点"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">担心点</dt>
                  <dd className="mt-1 text-slate-500">{city.worries || "还没有记录顾虑"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">代表大学</dt>
                  <dd className="mt-1 text-slate-500">{city.universities || "待补充"}</dd>
                </div>
              </dl>
              {city.links.length ? (
                <div className="mt-4 grid gap-2">
                  {city.links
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
        <EmptyState title="还没有添加城市" body="先从你想去的第一个城市开始，写下喜欢和担心。" />
      )}

      {editing ? (
        <Modal title={cities.some((item) => item.id === editing.id) ? "编辑城市" : "新增城市"} onClose={() => setEditing(null)}>
          <CityForm
            initial={editing}
            onSave={saveCity}
            onCancel={() => setEditing(null)}
            onUploadCityImages={onUploadCityImages}
            onDeleteCityImage={onDeleteCityImage}
          />
        </Modal>
      ) : null}
    </div>
  );
}
