import { emptyData, PROFILES_STORAGE_KEY, STORAGE_KEY } from "./constants";
import { ExplorerData, ProfilesState, StudentProfile, VolunteerChoice } from "./types";
import { makeId } from "./utils";

const now = () => new Date().toISOString();

const cloneEmptyData = (): ExplorerData => ({
  cities: [],
  majors: [],
  personas: [],
  choices: [],
  updatedAt: now(),
});

const isExplorerData = (value: unknown): value is ExplorerData => {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<ExplorerData>;
  return (
    Array.isArray(data.cities) &&
    Array.isArray(data.majors) &&
    Array.isArray(data.personas) &&
    Array.isArray(data.choices)
  );
};

const isProfilesState = (value: unknown): value is ProfilesState => {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<ProfilesState>;
  return (
    typeof state.activeProfileId === "string" &&
    Array.isArray(state.profiles) &&
    state.profiles.every(
      (profile) =>
        profile &&
        typeof profile === "object" &&
        typeof (profile as StudentProfile).id === "string" &&
        typeof (profile as StudentProfile).name === "string" &&
        isExplorerData((profile as StudentProfile).data),
    )
  );
};

const normalizeChoice = (choice: VolunteerChoice): VolunteerChoice => {
  const legacyWilling = choice.willing as string;
  return {
    ...choice,
    riskTag: choice.riskTag ?? "未分类",
    willing: legacyWilling === "还要想想" ? "勉强接受" : choice.willing,
    links: choice.links ?? [],
    images: choice.images ?? [],
  };
};

const normalizeData = (data: ExplorerData): ExplorerData => ({
  ...emptyData,
  ...data,
  cities: data.cities.map((city) => ({ ...city, links: city.links ?? [], images: city.images ?? [] })),
  majors: data.majors.map((major) => ({ ...major, links: major.links ?? [], images: major.images ?? [] })),
  personas: data.personas.map((persona) => ({ ...persona, links: persona.links ?? [], images: persona.images ?? [] })),
  choices: data.choices.map(normalizeChoice),
  updatedAt: data.updatedAt ?? now(),
});

export const createProfile = (name = "新的学生档案", data: ExplorerData = cloneEmptyData()): StudentProfile => ({
  id: makeId(),
  name,
  data: normalizeData(data),
  createdAt: now(),
  updatedAt: now(),
});

const createDefaultProfiles = (): ProfilesState => {
  const profile = createProfile("妹妹的志愿探索", cloneEmptyData());
  return { activeProfileId: profile.id, profiles: [profile] };
};

const migrateLegacyData = (): ProfilesState | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isExplorerData(parsed)) return null;
    const profile = createProfile("默认档案", parsed);
    return { activeProfileId: profile.id, profiles: [profile] };
  } catch {
    return null;
  }
};

export const loadProfiles = (): ProfilesState => {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isProfilesState(parsed)) {
        return {
          ...parsed,
          profiles: parsed.profiles.map((profile) => ({ ...profile, data: normalizeData(profile.data) })),
        };
      }
    }
    const migrated = migrateLegacyData();
    return migrated ?? createDefaultProfiles();
  } catch {
    return createDefaultProfiles();
  }
};

export const saveProfiles = (state: ProfilesState) => {
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(state));
};

export const parseImportedData = (text: string): ExplorerData => {
  const parsed = JSON.parse(text);
  if (!isExplorerData(parsed)) {
    throw new Error("文件内容不是单个志愿探索档案。");
  }
  return normalizeData({ ...emptyData, ...parsed, updatedAt: now() });
};

export const parseImportedProfiles = (text: string): ProfilesState => {
  const parsed = JSON.parse(text);
  if (isProfilesState(parsed)) {
    return {
      ...parsed,
      profiles: parsed.profiles.map((profile) => ({ ...profile, data: normalizeData(profile.data) })),
    };
  }
  if (isExplorerData(parsed)) {
    const profile = createProfile("导入的档案", parsed);
    return { activeProfileId: profile.id, profiles: [profile] };
  }
  throw new Error("文件内容不是 volunteer-explorer 的备份格式。");
};
