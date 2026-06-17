import { ExplorerData, Major, VolunteerChoice } from "./types";

export const STORAGE_KEY = "volunteer-explorer-data-v1";
export const PROFILES_STORAGE_KEY = "volunteer-explorer-profiles-v1";
export const DEADLINE = new Date("2026-06-30T18:00:00+08:00");

export const majorTagOptions = ["考公友好", "适合读研", "就业稳定", "数学少", "竞争激烈", "只是名字好听"];

export const riskOptions: VolunteerChoice["riskTag"][] = ["冲", "稳", "保", "垫", "未分类"];

export const linkSourceOptions = [
  "官方招生章程",
  "重庆志愿填报辅助系统",
  "阳光高考",
  "学校官网",
  "就业质量报告",
  "B站",
  "小红书",
  "知乎",
  "其他",
] as const;

export const emptyData: ExplorerData = {
  cities: [],
  majors: [],
  personas: [],
  choices: [],
  updatedAt: new Date().toISOString(),
};

export const sampleMajors: Pick<Major, "name" | "category" | "tags">[] = [
  { name: "法学", category: "法学类", tags: ["考公友好", "竞争激烈"] },
  { name: "汉语言文学", category: "中国语言文学类", tags: ["考公友好", "就业稳定"] },
  { name: "新闻传播学类", category: "文学类", tags: ["只是名字好听"] },
  { name: "会计学", category: "工商管理类", tags: ["就业稳定"] },
  { name: "心理学", category: "理学类", tags: ["适合读研"] },
];
