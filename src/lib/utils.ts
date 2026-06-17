import { ExplorerData, ImageItem, LinkItem, VolunteerChoice } from "./types";

export const makeId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

export const clampRating = (value: number) => Math.min(5, Math.max(1, value || 1));

export const splitTags = (value: string) =>
  value
    .split(/[，,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

export const joinTags = (tags: string[]) => tags.join("，");

export const makeLink = (): LinkItem => ({ id: makeId(), title: "", url: "", sourceType: "其他", notes: "" });

export const readFilesAsImages = async (files: FileList | null): Promise<ImageItem[]> => {
  if (!files?.length) return [];
  return Promise.all(
    Array.from(files).map(
      (file) =>
        new Promise<ImageItem>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              id: makeId(),
              name: file.name,
              dataUrl: String(reader.result),
              mimeType: file.type,
              sizeBytes: file.size,
            });
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        }),
    ),
  );
};

export const downloadTextFile = (filename: string, content: string, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const exportJson = (data: ExplorerData) => {
  downloadTextFile(
    `volunteer-explorer-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(data, null, 2),
    "application/json;charset=utf-8",
  );
};

export const csvEscape = (value: string | number | undefined) => {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const choicesToCsv = (choices: VolunteerChoice[]) => {
  const headers = [
    "学校",
    "专业",
    "城市",
    "学校层次",
    "2023最低分",
    "2023最低位次",
    "2024最低分",
    "2024最低位次",
    "2025最低分",
    "2025最低位次",
    "2026招生人数",
    "学费",
    "校区",
    "招生章程链接",
    "喜欢程度",
    "风险标签",
    "是否愿意被录取",
    "备注",
  ];
  const rows = choices.map((choice) => [
    choice.school,
    choice.major,
    choice.city,
    choice.schoolLevel,
    choice.score2023,
    choice.rank2023,
    choice.score2024,
    choice.rank2024,
    choice.score2025,
    choice.rank2025,
    choice.seats2026,
    choice.tuition,
    choice.campus,
    choice.admissionLink,
    choice.liking,
    choice.riskTag,
    choice.willing,
    choice.notes,
  ]);
  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
};

export const countByRisk = (choices: VolunteerChoice[]) =>
  choices.reduce(
    (acc, choice) => {
      acc[choice.riskTag] += 1;
      return acc;
    },
    { 冲: 0, 稳: 0, 保: 0, 垫: 0, 未分类: 0 },
  );

export const getCompletion = (data: ExplorerData) => {
  const city = Math.min(data.cities.length / 5, 1);
  const major = Math.min(data.majors.length / 6, 1);
  const persona = Math.min(data.personas.length / 5, 1);
  const choice = Math.min(data.choices.length / 12, 1);
  const total = (city + major + persona + choice) / 4;
  return { city, major, persona, choice, total };
};

export const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
