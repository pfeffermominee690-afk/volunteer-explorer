export type LinkSourceType =
  | "官方招生章程"
  | "重庆志愿填报辅助系统"
  | "阳光高考"
  | "学校官网"
  | "就业质量报告"
  | "B站"
  | "小红书"
  | "知乎"
  | "其他";

export type LinkItem = {
  id: string;
  title: string;
  url: string;
  sourceType?: LinkSourceType;
  notes?: string;
};

export type ImageItem = {
  id: string;
  name: string;
  dataUrl: string;
  filePath?: string;
  mimeType?: string;
  sizeBytes?: number;
};

export type City = {
  id: string;
  name: string;
  reasons: string;
  worries: string;
  universities: string;
  interest: number;
  tags: string[];
  notes: string;
  links: LinkItem[];
  images: ImageItem[];
  createdAt: string;
  updatedAt?: string;
};

export type Major = {
  id: string;
  name: string;
  category: string;
  learning: string;
  courses: string;
  fitFor: string;
  notFitFor: string;
  careers: string;
  postgraduate: string;
  mathPressure: string;
  interest: number;
  risk: string;
  tags: string[];
  links: LinkItem[];
  images: ImageItem[];
  createdAt: string;
};

export type Persona = {
  id: string;
  name: string;
  envyReason: string;
  abilities: string;
  relatedMajorIds: string[];
  education: string;
  difficulty: string;
  willingness: number;
  notes: string;
  links: LinkItem[];
  images: ImageItem[];
  createdAt: string;
};

export type ChoiceRisk = "冲" | "稳" | "保" | "垫" | "未分类";
export type YesNo = "愿意" | "勉强接受" | "不愿意";

export type VolunteerChoice = {
  id: string;
  school: string;
  major: string;
  city: string;
  schoolLevel: string;
  score2023: string;
  rank2023: string;
  score2024: string;
  rank2024: string;
  score2025: string;
  rank2025: string;
  seats2026: string;
  tuition: string;
  campus: string;
  admissionLink: string;
  liking: number;
  riskTag: ChoiceRisk;
  willing: YesNo;
  notes: string;
  links: LinkItem[];
  images: ImageItem[];
  createdAt: string;
  updatedAt?: string;
};

export type ExplorerData = {
  cities: City[];
  majors: Major[];
  personas: Persona[];
  choices: VolunteerChoice[];
  updatedAt: string;
};

export type StudentProfile = {
  id: string;
  name: string;
  data: ExplorerData;
  createdAt: string;
  updatedAt: string;
};

export type ProfilesState = {
  activeProfileId: string;
  profiles: StudentProfile[];
};

export type PageKey = "dashboard" | "cities" | "majors" | "personas" | "choices" | "report";

export type SyncState = "guest" | "idle" | "loading" | "saving" | "synced" | "error";
