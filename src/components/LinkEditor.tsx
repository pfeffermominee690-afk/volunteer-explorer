import { Plus, Trash2 } from "lucide-react";
import { linkSourceOptions } from "../lib/constants";
import { LinkItem, LinkSourceType } from "../lib/types";
import { makeLink } from "../lib/utils";
import { Button, Field, TextArea, TextInput } from "./ui";

type Props = {
  links: LinkItem[];
  onChange: (links: LinkItem[]) => void;
};

export function LinkEditor({ links, onChange }: Props) {
  const updateLink = (id: string, patch: Partial<LinkItem>) => {
    onChange(links.map((link) => (link.id === id ? { ...link, ...patch } : link)));
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-sm font-medium text-slate-700">资料链接</span>
          <p className="mt-1 text-xs text-slate-500">官方信息优先，经验帖只能参考。</p>
        </div>
        <Button variant="secondary" onClick={() => onChange([...links, makeLink()])}>
          <Plus className="size-4" />
          添加链接
        </Button>
      </div>
      {links.map((link) => (
        <div key={link.id} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 lg:grid-cols-[1fr_1.2fr_1fr_auto]">
          <Field label="标题">
            <TextInput value={link.title} onChange={(value) => updateLink(link.id, { title: value })} placeholder="例如：学校招生章程、城市攻略" />
          </Field>
          <Field label="网址">
            <TextInput value={link.url} onChange={(value) => updateLink(link.id, { url: value })} placeholder="粘贴网页链接" />
          </Field>
          <Field label="来源类型">
            <select
              value={link.sourceType ?? "其他"}
              onChange={(event) => updateLink(link.id, { sourceType: event.target.value as LinkSourceType })}
              className="min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
            >
              {linkSourceOptions.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <Button variant="quiet" onClick={() => onChange(links.filter((item) => item.id !== link.id))}>
              <Trash2 className="size-4" />
            </Button>
          </div>
          <div className="lg:col-span-4">
            <Field label="备注">
              <TextArea value={link.notes ?? ""} onChange={(value) => updateLink(link.id, { notes: value })} placeholder="记录这个链接里最值得注意的一句话" />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}
