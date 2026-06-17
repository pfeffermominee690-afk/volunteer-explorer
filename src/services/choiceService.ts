import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../lib/database.types";
import { ChoiceRisk, ImageItem, LinkSourceType, VolunteerChoice, YesNo } from "../lib/types";
import { clampRating, makeId } from "../lib/utils";

type Client = SupabaseClient<Database>;
type ChoiceRow = Database["public"]["Tables"]["volunteer_options"]["Row"];
type LinkRow = Database["public"]["Tables"]["links"]["Row"];
type AttachmentRow = Database["public"]["Tables"]["attachments"]["Row"];

const toNumber = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const toText = (value: number | null) => (value == null ? "" : String(value));

const toChoice = async (supabase: Client, row: ChoiceRow, links: LinkRow[], attachments: AttachmentRow[]): Promise<VolunteerChoice> => {
  const images = await Promise.all(
    attachments.map(async (attachment): Promise<ImageItem> => {
      const signed = await supabase.storage.from("user-uploads").createSignedUrl(attachment.file_path, 60 * 60);
      return {
        id: attachment.id,
        name: attachment.file_name,
        dataUrl: signed.data?.signedUrl ?? attachment.public_url ?? "",
        filePath: attachment.file_path,
        mimeType: attachment.mime_type,
        sizeBytes: attachment.size_bytes,
      };
    }),
  );

  return {
    id: row.id,
    school: row.university,
    major: row.major,
    city: row.city ?? "",
    schoolLevel: row.university_level ?? "",
    score2023: toText(row.min_score_2023),
    rank2023: toText(row.min_rank_2023),
    score2024: toText(row.min_score_2024),
    rank2024: toText(row.min_rank_2024),
    score2025: toText(row.min_score_2025),
    rank2025: toText(row.min_rank_2025),
    seats2026: toText(row.plan_2026),
    tuition: row.tuition ?? "",
    campus: row.campus ?? "",
    admissionLink: row.admission_rules_url ?? "",
    liking: row.preference_score,
    riskTag: row.risk_label as ChoiceRisk,
    willing: row.willing_to_accept as YesNo,
    notes: row.notes ?? "",
    links: links.map((link) => ({
      id: link.id,
      title: link.title,
      url: link.url,
      sourceType: link.source_type as LinkSourceType,
      notes: link.notes ?? "",
    })),
    images,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const listCloudChoices = async (supabase: Client, userId: string): Promise<VolunteerChoice[]> => {
  const [{ data: choices, error: choiceError }, { data: links, error: linkError }, { data: attachments, error: attachmentError }] =
    await Promise.all([
      supabase.from("volunteer_options").select("*").eq("user_id", userId).order("preference_score", { ascending: false }),
      supabase.from("links").select("*").eq("user_id", userId).eq("entity_type", "volunteer_option"),
      supabase.from("attachments").select("*").eq("user_id", userId).eq("entity_type", "volunteer_option"),
    ]);

  if (choiceError) throw choiceError;
  if (linkError) throw linkError;
  if (attachmentError) throw attachmentError;

  return Promise.all(
    (choices ?? []).map((choice) =>
      toChoice(
        supabase,
        choice,
        (links ?? []).filter((link) => link.entity_id === choice.id),
        (attachments ?? []).filter((attachment) => attachment.entity_id === choice.id),
      ),
    ),
  );
};

export const saveCloudChoice = async (supabase: Client, userId: string, choice: VolunteerChoice): Promise<VolunteerChoice> => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("volunteer_options")
    .upsert({
      id: choice.id,
      user_id: userId,
      university: choice.school,
      major: choice.major,
      city: choice.city,
      university_level: choice.schoolLevel,
      min_score_2023: toNumber(choice.score2023),
      min_rank_2023: toNumber(choice.rank2023),
      min_score_2024: toNumber(choice.score2024),
      min_rank_2024: toNumber(choice.rank2024),
      min_score_2025: toNumber(choice.score2025),
      min_rank_2025: toNumber(choice.rank2025),
      plan_2026: toNumber(choice.seats2026),
      tuition: choice.tuition,
      campus: choice.campus,
      admission_rules_url: choice.admissionLink,
      preference_score: clampRating(choice.liking),
      risk_label: choice.riskTag,
      willing_to_accept: choice.willing,
      notes: choice.notes,
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;

  const { error: deleteLinkError } = await supabase
    .from("links")
    .delete()
    .eq("user_id", userId)
    .eq("entity_type", "volunteer_option")
    .eq("entity_id", choice.id);
  if (deleteLinkError) throw deleteLinkError;

  const validLinks = choice.links.filter((link) => link.url.trim());

  if (validLinks.length) {
    const { error: insertLinkError } = await supabase.from("links").insert(
      validLinks.map((link) => ({
        id: link.id,
        user_id: userId,
        entity_type: "volunteer_option",
        entity_id: choice.id,
        title: link.title || link.url,
        url: link.url,
        source_type: link.sourceType ?? "其他",
        notes: link.notes ?? null,
      })),
    );
    if (insertLinkError) throw insertLinkError;
  }

  return { ...choice, id: data.id, createdAt: data.created_at, updatedAt: data.updated_at };
};

export const deleteCloudChoice = async (supabase: Client, userId: string, choice: VolunteerChoice) => {
  const filePaths = choice.images.map((image) => image.filePath).filter(Boolean) as string[];
  if (filePaths.length) await supabase.storage.from("user-uploads").remove(filePaths);
  await supabase.from("attachments").delete().eq("user_id", userId).eq("entity_type", "volunteer_option").eq("entity_id", choice.id);
  await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "volunteer_option").eq("entity_id", choice.id);
  const { error } = await supabase.from("volunteer_options").delete().eq("user_id", userId).eq("id", choice.id);
  if (error) throw error;
};

export const uploadChoiceImages = async (supabase: Client, userId: string, choiceId: string, files: File[]) => {
  for (const file of files) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const safeName = `${makeId()}.${ext}`;
    const filePath = `${userId}/volunteer_option/${choiceId}/${safeName}`;
    const { error: uploadError } = await supabase.storage.from("user-uploads").upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { error: insertError } = await supabase.from("attachments").insert({
      user_id: userId,
      entity_type: "volunteer_option",
      entity_id: choiceId,
      file_name: file.name,
      file_path: filePath,
      public_url: null,
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (insertError) throw insertError;
  }
};

export const deleteChoiceImage = async (supabase: Client, userId: string, image: ImageItem) => {
  if (image.filePath) {
    const { error: storageError } = await supabase.storage.from("user-uploads").remove([image.filePath]);
    if (storageError) throw storageError;
  }
  const { error } = await supabase.from("attachments").delete().eq("user_id", userId).eq("id", image.id);
  if (error) throw error;
};
