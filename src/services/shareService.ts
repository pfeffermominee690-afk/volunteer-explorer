import { SupabaseClient } from "@supabase/supabase-js";
import { Database, Json } from "../lib/database.types";
import { makeId } from "../lib/utils";

type Client = SupabaseClient<Database>;
type ShareReport = Database["public"]["Tables"]["share_reports"]["Row"];

export type SharedReportPayload = {
  share: ShareReport;
  cities: Record<string, unknown>[];
  majors: Record<string, unknown>[];
  role_models: Record<string, unknown>[];
  volunteer_options: Record<string, unknown>[];
};

export const createShareReport = async (supabase: Client, userId: string, title = "高考志愿探索报告") => {
  const shareToken = makeId().replace(/-/g, "");
  const { data, error } = await supabase
    .from("share_reports")
    .insert({
      user_id: userId,
      share_token: shareToken,
      title,
      is_active: true,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const getActiveShareReport = async (supabase: Client, userId: string) => {
  const { data, error } = await supabase
    .from("share_reports")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const closeShareReport = async (supabase: Client, reportId: string) => {
  const { error } = await supabase.from("share_reports").update({ is_active: false }).eq("id", reportId);
  if (error) throw error;
};

export const getSharedReport = async (supabase: Client, token: string): Promise<SharedReportPayload | null> => {
  const { data, error } = await supabase.rpc("get_shared_report", { token });
  if (error) throw error;
  if (!data) return null;
  return data as Json as SharedReportPayload;
};
