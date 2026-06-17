import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { Session } from "@supabase/supabase-js";
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CloudUpload,
  Download,
  FileUp,
  GraduationCap,
  Home,
  LogOut,
  MapPinned,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { Dashboard } from "./pages/Dashboard";
import { CitiesPage } from "./pages/CitiesPage";
import { MajorsPage } from "./pages/MajorsPage";
import { PersonasPage } from "./pages/PersonasPage";
import { ChoicesPage } from "./pages/ChoicesPage";
import { ReportPage } from "./pages/ReportPage";
import { AuthPage } from "./pages/AuthPage";
import { SharePage } from "./pages/SharePage";
import { City, ExplorerData, ImageItem, Major, PageKey, Persona, ProfilesState, SyncState, VolunteerChoice } from "./lib/types";
import { createProfile, loadProfiles, parseImportedData, parseImportedProfiles, saveProfiles } from "./lib/storage";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { downloadTextFile, exportJson, getCompletion } from "./lib/utils";
import { Button, ProgressBar } from "./components/ui";
import { deleteCityImage, deleteCloudCity, listCloudCities, saveCloudCity, uploadCityImages } from "./services/cityService";
import { deleteCloudMajor, deleteMajorImage, listCloudMajors, saveCloudMajor, uploadMajorImages } from "./services/majorService";
import { deleteCloudPersona, deletePersonaImage, listCloudPersonas, saveCloudPersona, uploadPersonaImages } from "./services/personaService";
import { deleteChoiceImage, deleteCloudChoice, listCloudChoices, saveCloudChoice, uploadChoiceImages } from "./services/choiceService";

const navItems = [
  { key: "dashboard" as PageKey, label: "首页", icon: Home },
  { key: "cities" as PageKey, label: "城市", icon: MapPinned },
  { key: "majors" as PageKey, label: "专业", icon: BookOpen },
  { key: "personas" as PageKey, label: "人物", icon: BriefcaseBusiness },
  { key: "choices" as PageKey, label: "候选池", icon: GraduationCap },
  { key: "report" as PageKey, label: "报告", icon: BarChart3 },
];

function App() {
  const shareToken = window.location.pathname.startsWith("/share/") ? decodeURIComponent(window.location.pathname.replace("/share/", "")) : "";
  if (shareToken) {
    return <SharePage token={shareToken} />;
  }

  const [page, setPage] = useState<PageKey>("dashboard");
  const [profilesState, setProfilesState] = useState<ProfilesState>(() => loadProfiles());
  const [session, setSession] = useState<Session | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [cloudCities, setCloudCities] = useState<City[]>([]);
  const [cloudMajors, setCloudMajors] = useState<Major[]>([]);
  const [cloudPersonas, setCloudPersonas] = useState<Persona[]>([]);
  const [cloudChoices, setCloudChoices] = useState<VolunteerChoice[]>([]);
  const [syncState, setSyncState] = useState<SyncState>("guest");
  const [importMessage, setImportMessage] = useState("");

  const activeProfile =
    profilesState.profiles.find((profile) => profile.id === profilesState.activeProfileId) ??
    profilesState.profiles[0] ??
    createProfile("妹妹的志愿探索");
  const isCloudUser = Boolean(session && supabase);
  const data: ExplorerData = isCloudUser
    ? { ...activeProfile.data, cities: cloudCities, majors: cloudMajors, personas: cloudPersonas, choices: cloudChoices }
    : activeProfile.data;
  const completion = useMemo(() => getCompletion(data), [data]);

  useEffect(() => {
    saveProfiles(profilesState);
  }, [profilesState]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: authData }) => {
      setSession(authData.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) setGuestMode(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !session?.user.id) {
      setCloudCities([]);
      setCloudMajors([]);
      setCloudPersonas([]);
      setCloudChoices([]);
      setSyncState(guestMode ? "guest" : "idle");
      return;
    }

    const userId = session.user.id;
    const load = async () => {
      setSyncState("loading");
      try {
        await client.from("profiles").upsert({ id: userId, display_name: session.user.email ?? "", role: "student" });
        const [nextCities, nextMajors, nextPersonas, nextChoices] = await Promise.all([
          listCloudCities(client, userId),
          listCloudMajors(client, userId),
          listCloudPersonas(client, userId),
          listCloudChoices(client, userId),
        ]);
        setCloudCities(nextCities);
        setCloudMajors(nextMajors);
        setCloudPersonas(nextPersonas);
        setCloudChoices(nextChoices);
        setSyncState("synced");
      } catch {
        setSyncState("error");
      }
    };
    load();
  }, [guestMode, session]);

  const updateActiveProfileData = (patch: Partial<ExplorerData>) => {
    setProfilesState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === activeProfile.id
          ? {
              ...profile,
              data: { ...profile.data, ...patch, updatedAt: new Date().toISOString() },
              updatedAt: new Date().toISOString(),
            }
          : profile,
      ),
    }));
  };

  const setActiveProfileId = (activeProfileId: string) => {
    setProfilesState((current) => ({ ...current, activeProfileId }));
  };

  const addProfile = () => {
    const name = window.prompt("新档案名称", "妹妹的志愿探索");
    if (!name?.trim()) return;
    const profile = createProfile(name.trim());
    setProfilesState((current) => ({ activeProfileId: profile.id, profiles: [...current.profiles, profile] }));
  };

  const renameProfile = () => {
    const name = window.prompt("修改档案名称", activeProfile.name);
    if (!name?.trim()) return;
    setProfilesState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === activeProfile.id ? { ...profile, name: name.trim(), updatedAt: new Date().toISOString() } : profile,
      ),
    }));
  };

  const deleteProfile = () => {
    if (profilesState.profiles.length <= 1) {
      window.alert("至少保留一个档案。");
      return;
    }
    const ok = window.confirm(`确定删除“${activeProfile.name}”吗？删除前建议先导出 JSON 备份。`);
    if (!ok) return;
    setProfilesState((current) => {
      const profiles = current.profiles.filter((profile) => profile.id !== activeProfile.id);
      return { activeProfileId: profiles[0].id, profiles };
    });
  };

  const exportAllProfiles = () => {
    downloadTextFile(
      `volunteer-explorer-all-profiles-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(profilesState, null, 2),
      "application/json;charset=utf-8",
    );
  };

  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text) as Partial<ProfilesState>;
      if (Array.isArray(raw.profiles) && typeof raw.activeProfileId === "string") {
        const importedProfiles = parseImportedProfiles(text);
        const ok = window.confirm("这个文件包含多个档案。是否用它替换当前所有档案？");
        if (!ok) return;
        setProfilesState(importedProfiles);
        setImportMessage("全部档案已导入");
      } else {
        const importedData = parseImportedData(text);
        const profile = createProfile(file.name.replace(/\.json$/i, "") || "导入的档案", importedData);
        setProfilesState((current) => ({ activeProfileId: profile.id, profiles: [...current.profiles, profile] }));
        setImportMessage("已作为新档案导入");
      }
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : "导入失败，请检查文件。");
    } finally {
      event.target.value = "";
      window.setTimeout(() => setImportMessage(""), 2500);
    }
  };

  const refreshCloudCities = async () => {
    if (!supabase || !session?.user.id) return;
    setCloudCities(await listCloudCities(supabase, session.user.id));
  };

  const refreshCloudMajors = async () => {
    if (!supabase || !session?.user.id) return;
    setCloudMajors(await listCloudMajors(supabase, session.user.id));
  };

  const refreshCloudPersonas = async () => {
    if (!supabase || !session?.user.id) return;
    setCloudPersonas(await listCloudPersonas(supabase, session.user.id));
  };

  const refreshCloudChoices = async () => {
    if (!supabase || !session?.user.id) return;
    setCloudChoices(await listCloudChoices(supabase, session.user.id));
  };

  const handleSaveCity = async (city: City) => {
    if (!supabase || !session?.user.id) {
      const exists = activeProfile.data.cities.some((item) => item.id === city.id);
      updateActiveProfileData({ cities: exists ? activeProfile.data.cities.map((item) => (item.id === city.id ? city : item)) : [city, ...activeProfile.data.cities] });
      return;
    }
    setSyncState("saving");
    try {
      const saved = await saveCloudCity(supabase, session.user.id, city);
      setCloudCities((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists ? current.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)) : [saved, ...current];
      });
      await refreshCloudCities();
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleDeleteCity = async (city: City) => {
    if (!window.confirm(`确定删除“${city.name}”吗？`)) return;
    if (!supabase || !session?.user.id) {
      updateActiveProfileData({ cities: activeProfile.data.cities.filter((item) => item.id !== city.id) });
      return;
    }
    setSyncState("saving");
    try {
      await deleteCloudCity(supabase, session.user.id, city);
      setCloudCities((current) => current.filter((item) => item.id !== city.id));
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleUploadCityImages = async (cityId: string, files: File[]) => {
    if (!supabase || !session?.user.id) return;
    if (!cloudCities.some((city) => city.id === cityId)) {
      throw new Error("请先保存城市，再上传云端图片。");
    }
    setSyncState("saving");
    await uploadCityImages(supabase, session.user.id, cityId, files);
    await refreshCloudCities();
    setSyncState("synced");
  };

  const handleDeleteCityImage = async (image: ImageItem) => {
    if (!supabase || !session?.user.id) return;
    setSyncState("saving");
    await deleteCityImage(supabase, session.user.id, image);
    await refreshCloudCities();
    setSyncState("synced");
  };

  const handleSaveMajor = async (major: Major) => {
    if (!supabase || !session?.user.id) {
      const exists = activeProfile.data.majors.some((item) => item.id === major.id);
      updateActiveProfileData({ majors: exists ? activeProfile.data.majors.map((item) => (item.id === major.id ? major : item)) : [major, ...activeProfile.data.majors] });
      return;
    }
    setSyncState("saving");
    try {
      const saved = await saveCloudMajor(supabase, session.user.id, major);
      setCloudMajors((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists ? current.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)) : [saved, ...current];
      });
      await refreshCloudMajors();
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleDeleteMajor = async (major: Major) => {
    if (!window.confirm(`确定删除“${major.name}”吗？`)) return;
    if (!supabase || !session?.user.id) {
      updateActiveProfileData({ majors: activeProfile.data.majors.filter((item) => item.id !== major.id) });
      return;
    }
    setSyncState("saving");
    try {
      await deleteCloudMajor(supabase, session.user.id, major);
      setCloudMajors((current) => current.filter((item) => item.id !== major.id));
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleUploadMajorImages = async (majorId: string, files: File[]) => {
    if (!supabase || !session?.user.id) return;
    if (!cloudMajors.some((major) => major.id === majorId)) {
      throw new Error("请先保存专业，再上传云端图片。");
    }
    setSyncState("saving");
    await uploadMajorImages(supabase, session.user.id, majorId, files);
    await refreshCloudMajors();
    setSyncState("synced");
  };

  const handleDeleteMajorImage = async (image: ImageItem) => {
    if (!supabase || !session?.user.id) return;
    setSyncState("saving");
    await deleteMajorImage(supabase, session.user.id, image);
    await refreshCloudMajors();
    setSyncState("synced");
  };

  const handleSavePersona = async (persona: Persona) => {
    if (!supabase || !session?.user.id) {
      const exists = activeProfile.data.personas.some((item) => item.id === persona.id);
      updateActiveProfileData({
        personas: exists ? activeProfile.data.personas.map((item) => (item.id === persona.id ? persona : item)) : [persona, ...activeProfile.data.personas],
      });
      return;
    }
    setSyncState("saving");
    try {
      const saved = await saveCloudPersona(supabase, session.user.id, persona);
      setCloudPersonas((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists ? current.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)) : [saved, ...current];
      });
      await refreshCloudPersonas();
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleDeletePersona = async (persona: Persona) => {
    if (!window.confirm(`确定删除“${persona.name}”吗？`)) return;
    if (!supabase || !session?.user.id) {
      updateActiveProfileData({ personas: activeProfile.data.personas.filter((item) => item.id !== persona.id) });
      return;
    }
    setSyncState("saving");
    try {
      await deleteCloudPersona(supabase, session.user.id, persona);
      setCloudPersonas((current) => current.filter((item) => item.id !== persona.id));
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleUploadPersonaImages = async (personaId: string, files: File[]) => {
    if (!supabase || !session?.user.id) return;
    if (!cloudPersonas.some((persona) => persona.id === personaId)) {
      throw new Error("请先保存人物/职业，再上传云端图片。");
    }
    setSyncState("saving");
    await uploadPersonaImages(supabase, session.user.id, personaId, files);
    await refreshCloudPersonas();
    setSyncState("synced");
  };

  const handleDeletePersonaImage = async (image: ImageItem) => {
    if (!supabase || !session?.user.id) return;
    setSyncState("saving");
    await deletePersonaImage(supabase, session.user.id, image);
    await refreshCloudPersonas();
    setSyncState("synced");
  };

  const handleSaveChoice = async (choice: VolunteerChoice) => {
    if (!supabase || !session?.user.id) {
      const exists = activeProfile.data.choices.some((item) => item.id === choice.id);
      updateActiveProfileData({
        choices: exists ? activeProfile.data.choices.map((item) => (item.id === choice.id ? choice : item)) : [choice, ...activeProfile.data.choices],
      });
      return;
    }
    setSyncState("saving");
    try {
      const saved = await saveCloudChoice(supabase, session.user.id, choice);
      setCloudChoices((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists ? current.map((item) => (item.id === saved.id ? { ...item, ...saved } : item)) : [saved, ...current];
      });
      await refreshCloudChoices();
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleDeleteChoice = async (choice: VolunteerChoice) => {
    if (!window.confirm(`确定删除“${choice.school} - ${choice.major}”吗？`)) return;
    if (!supabase || !session?.user.id) {
      updateActiveProfileData({ choices: activeProfile.data.choices.filter((item) => item.id !== choice.id) });
      return;
    }
    setSyncState("saving");
    try {
      await deleteCloudChoice(supabase, session.user.id, choice);
      setCloudChoices((current) => current.filter((item) => item.id !== choice.id));
      setSyncState("synced");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const handleUploadChoiceImages = async (choiceId: string, files: File[]) => {
    if (!supabase || !session?.user.id) return;
    if (!cloudChoices.some((choice) => choice.id === choiceId)) {
      throw new Error("请先保存志愿，再上传云端图片。");
    }
    setSyncState("saving");
    await uploadChoiceImages(supabase, session.user.id, choiceId, files);
    await refreshCloudChoices();
    setSyncState("synced");
  };

  const handleDeleteChoiceImage = async (image: ImageItem) => {
    if (!supabase || !session?.user.id) return;
    setSyncState("saving");
    await deleteChoiceImage(supabase, session.user.id, image);
    await refreshCloudChoices();
    setSyncState("synced");
  };

  const importLocalCitiesToCloud = async () => {
    if (!supabase || !session?.user.id) return;
    if (!activeProfile.data.cities.length) {
      window.alert("当前本地档案没有城市数据。");
      return;
    }
    setSyncState("saving");
    try {
      for (const city of activeProfile.data.cities) {
        await saveCloudCity(supabase, session.user.id, { ...city, images: [] });
      }
      await refreshCloudCities();
      setSyncState("synced");
      window.alert("本地城市数据已导入云端。图片请重新上传到云端 Storage。");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const importLocalMajorsToCloud = async () => {
    if (!supabase || !session?.user.id) return;
    if (!activeProfile.data.majors.length) {
      window.alert("当前本地档案没有专业数据。");
      return;
    }
    setSyncState("saving");
    try {
      for (const major of activeProfile.data.majors) {
        await saveCloudMajor(supabase, session.user.id, { ...major, images: [] });
      }
      await refreshCloudMajors();
      setSyncState("synced");
      window.alert("本地专业数据已导入云端。图片请重新上传到云端 Storage。");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const importLocalPersonasToCloud = async () => {
    if (!supabase || !session?.user.id) return;
    if (!activeProfile.data.personas.length) {
      window.alert("当前本地档案没有人物/职业数据。");
      return;
    }
    setSyncState("saving");
    try {
      for (const persona of activeProfile.data.personas) {
        await saveCloudPersona(supabase, session.user.id, { ...persona, images: [] });
      }
      await refreshCloudPersonas();
      setSyncState("synced");
      window.alert("本地人物/职业数据已导入云端。图片请重新上传到云端 Storage。");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const importLocalChoicesToCloud = async () => {
    if (!supabase || !session?.user.id) return;
    if (!activeProfile.data.choices.length) {
      window.alert("当前本地档案没有志愿候选池数据。");
      return;
    }
    setSyncState("saving");
    try {
      for (const choice of activeProfile.data.choices) {
        await saveCloudChoice(supabase, session.user.id, { ...choice, images: [] });
      }
      await refreshCloudChoices();
      setSyncState("synced");
      window.alert("本地志愿候选池已导入云端。图片请重新上传到云端 Storage。");
    } catch {
      setSyncState("error");
      window.alert("同步失败，请稍后重试");
    }
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setSession(null);
    setCloudCities([]);
    setCloudMajors([]);
    setCloudPersonas([]);
    setCloudChoices([]);
    setPage("dashboard");
  };

  const guardedPage = !session && !guestMode && page !== "dashboard";
  const pageContent = guardedPage ? (
    <AuthPage onGuest={() => setGuestMode(true)} />
  ) : (
    {
      dashboard: <Dashboard data={data} goTo={setPage} />,
      cities: (
        <CitiesPage
          cities={data.cities}
          syncState={isCloudUser ? syncState : "guest"}
          onSaveCity={handleSaveCity}
          onDeleteCity={handleDeleteCity}
          onUploadCityImages={isCloudUser ? handleUploadCityImages : undefined}
          onDeleteCityImage={isCloudUser ? handleDeleteCityImage : undefined}
        />
      ),
      majors: (
        <MajorsPage
          majors={data.majors}
          syncState={isCloudUser ? syncState : "guest"}
          onSaveMajor={handleSaveMajor}
          onDeleteMajor={handleDeleteMajor}
          onUploadMajorImages={isCloudUser ? handleUploadMajorImages : undefined}
          onDeleteMajorImage={isCloudUser ? handleDeleteMajorImage : undefined}
        />
      ),
      personas: (
        <PersonasPage
          personas={data.personas}
          majors={data.majors}
          syncState={isCloudUser ? syncState : "guest"}
          onSavePersona={handleSavePersona}
          onDeletePersona={handleDeletePersona}
          onUploadPersonaImages={isCloudUser ? handleUploadPersonaImages : undefined}
          onDeletePersonaImage={isCloudUser ? handleDeletePersonaImage : undefined}
        />
      ),
      choices: (
        <ChoicesPage
          choices={data.choices}
          syncState={isCloudUser ? syncState : "guest"}
          onSaveChoice={handleSaveChoice}
          onDeleteChoice={handleDeleteChoice}
          onUploadChoiceImages={isCloudUser ? handleUploadChoiceImages : undefined}
          onDeleteChoiceImage={isCloudUser ? handleDeleteChoiceImage : undefined}
        />
      ),
      report: <ReportPage data={data} userId={session?.user.id} />,
    }[page]
  );

  return (
    <div className="min-h-screen bg-[#f6f8f5] text-slate-900">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(20,120,110,0.10),transparent_30%),radial-gradient(circle_at_90%_12%,rgba(245,158,11,0.12),transparent_28%)]" />
      <div className="relative grid min-h-screen lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-white/80 bg-white/80 px-4 py-4 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
          <div className="flex items-center justify-between gap-4 lg:block">
            <button type="button" onClick={() => setPage("dashboard")} className="text-left">
              <div className="text-xl font-semibold text-slate-950">Volunteer Explorer</div>
              <div className="mt-1 text-sm text-slate-500">高考志愿探索工作台</div>
            </button>
            <div className="hidden rounded-lg bg-teal-50 p-4 lg:mt-6 lg:block">
              <div className="flex justify-between text-sm text-teal-900">
                <span>总进度</span>
                <span>{Math.round(completion.total * 100)}%</span>
              </div>
              <div className="mt-3">
                <ProgressBar value={completion.total} />
              </div>
            </div>
          </div>

          <section className="mt-5 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-100">
            {session ? (
              <div className="grid gap-3">
                <p className="truncate text-sm font-medium text-slate-700">{session.user.email}</p>
                <p className="text-xs text-teal-700">{syncState === "error" ? "同步失败，请稍后重试" : "云同步已开启"}</p>
                <Button variant="secondary" onClick={signOut}>
                  <LogOut className="size-4" />
                  退出登录
                </Button>
              </div>
            ) : (
              <div className="grid gap-3">
                <p className="text-sm font-medium text-slate-700">{guestMode ? "游客模式" : "未登录"}</p>
                <p className="text-xs leading-5 text-slate-500">
                  {guestMode ? "游客数据只保存在本机浏览器。" : "登录后探索数据可同步到 Supabase 云端。"}
                </p>
                <Button variant="secondary" onClick={() => setPage("cities")}>
                  登录 / 注册
                </Button>
              </div>
            )}
          </section>

          {!session ? (
            <section className="mt-4 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-100">
              <label className="grid gap-2 text-sm font-medium text-slate-700">
                本地档案
                <select
                  value={activeProfile.id}
                  onChange={(event) => setActiveProfileId(event.target.value)}
                  className="min-h-10 rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
                >
                  {profilesState.profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button variant="quiet" className="min-h-9 px-2" onClick={addProfile}>
                  <Plus className="size-4" />
                </Button>
                <Button variant="quiet" className="min-h-9 px-2" onClick={renameProfile}>
                  <PenLine className="size-4" />
                </Button>
                <Button variant="quiet" className="min-h-9 px-2 text-rose-600" onClick={deleteProfile}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </section>
          ) : null}

          <nav className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:mt-5 lg:grid lg:overflow-visible lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setPage(item.key)}
                  className={`flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm font-medium transition ${
                    active ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 hidden gap-3 lg:grid">
            <Button variant="secondary" onClick={() => exportJson(data)}>
              <Download className="size-4" />
              导出当前档案
            </Button>
            <Button variant="secondary" onClick={exportAllProfiles}>
              <Download className="size-4" />
              导出全部本地档案
            </Button>
            {session ? (
              <Button variant="secondary" onClick={importLocalCitiesToCloud}>
                <CloudUpload className="size-4" />
                本地城市导入云端
              </Button>
            ) : null}
            {session ? (
              <Button variant="secondary" onClick={importLocalMajorsToCloud}>
                <CloudUpload className="size-4" />
                本地专业导入云端
              </Button>
            ) : null}
            {session ? (
              <Button variant="secondary" onClick={importLocalPersonasToCloud}>
                <CloudUpload className="size-4" />
                本地人物导入云端
              </Button>
            ) : null}
            {session ? (
              <Button variant="secondary" onClick={importLocalChoicesToCloud}>
                <CloudUpload className="size-4" />
                本地候选池导入云端
              </Button>
            ) : null}
            <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-teal-800 ring-1 ring-teal-200 transition hover:bg-teal-50">
              <FileUp className="size-4" />
              导入 JSON
              <input className="sr-only" type="file" accept="application/json,.json" onChange={importJson} />
            </label>
            {importMessage ? <p className="text-sm text-slate-500">{importMessage}</p> : null}
          </div>
        </aside>

        <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-7xl">
            {!isSupabaseConfigured ? (
              <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Supabase 环境变量尚未配置。部署到 Vercel 前，请填写 VITE_SUPABASE_URL 和 VITE_SUPABASE_PUBLISHABLE_KEY。
              </div>
            ) : null}
            <div className="mb-5 flex flex-wrap justify-end gap-3 lg:hidden">
              <Button variant="secondary" onClick={() => exportJson(data)}>
                <Download className="size-4" />
                导出当前档案
              </Button>
              <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-teal-800 ring-1 ring-teal-200 transition hover:bg-teal-50">
                <FileUp className="size-4" />
                导入 JSON
                <input className="sr-only" type="file" accept="application/json,.json" onChange={importJson} />
              </label>
              {importMessage ? <p className="w-full text-right text-sm text-slate-500">{importMessage}</p> : null}
            </div>
            {pageContent}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
