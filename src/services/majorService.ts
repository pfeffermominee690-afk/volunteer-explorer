import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../lib/database.types";
import { ImageItem, LinkSourceType, Major } from "../lib/types";
import { makeId } from "../lib/utils";

type Client = SupabaseClient<Database>;
type MajorRow = Database["public"]["Tables"]["majors"]["Row"];
type LinkRow = Database["public"]["Tables"]["links"]["Row"];
type AttachmentRow = Database["public"]["Tables"]["attachments"]["Row"];

const toMajor = async (supabase: Client, row: MajorRow, links: LinkRow[], attachments: AttachmentRow[]): Promise<Major> => {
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
    name: row.name,
    category: row.category ?? "",
    learning: row.description ?? "",
    courses: row.core_courses ?? "",
    fitFor: row.suitable_for ?? "",
    notFitFor: row.unsuitable_for ?? "",
    careers: row.career_paths ?? "",
    postgraduate: row.postgraduate_advice ?? "",
    mathPressure: row.math_pressure ?? "",
    interest: row.interest_score,
    risk: row.risk_notes ?? "",
    tags: row.tags ?? [],
    links: links.map((link) => ({
      id: link.id,
      title: link.title,
      url: link.url,
      sourceType: link.source_type as LinkSourceType,
      notes: link.notes ?? "",
    })),
    images,
    createdAt: row.created_at,
  };
};

export const listCloudMajors = async (supabase: Client, userId: string): Promise<Major[]> => {
  const [{ data: majors, error: majorError }, { data: links, error: linkError }, { data: attachments, error: attachmentError }] =
    await Promise.all([
      supabase.from("majors").select("*").eq("user_id", userId).order("interest_score", { ascending: false }),
      supabase.from("links").select("*").eq("user_id", userId).eq("entity_type", "major"),
      supabase.from("attachments").select("*").eq("user_id", userId).eq("entity_type", "major"),
    ]);

  if (majorError) throw majorError;
  if (linkError) throw linkError;
  if (attachmentError) throw attachmentError;

  return Promise.all(
    (majors ?? []).map((major) =>
      toMajor(
        supabase,
        major,
        (links ?? []).filter((link) => link.entity_id === major.id),
        (attachments ?? []).filter((attachment) => attachment.entity_id === major.id),
      ),
    ),
  );
};

export const saveCloudMajor = async (supabase: Client, userId: string, major: Major): Promise<Major> => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("majors")
    .upsert({
      id: major.id,
      user_id: userId,
      name: major.name,
      category: major.category,
      description: major.learning,
      core_courses: major.courses,
      suitable_for: major.fitFor,
      unsuitable_for: major.notFitFor,
      career_paths: major.careers,
      postgraduate_advice: major.postgraduate,
      math_pressure: major.mathPressure,
      interest_score: major.interest,
      risk_notes: major.risk,
      tags: major.tags,
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;

  const { error: deleteLinkError } = await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "major").eq("entity_id", major.id);
  if (deleteLinkError) throw deleteLinkError;

  const validLinks = major.links.filter((link) => link.url.trim());
  if (validLinks.length) {
    const { error: insertLinkError } = await supabase.from("links").insert(
      validLinks.map((link) => ({
        id: link.id,
        user_id: userId,
        entity_type: "major",
        entity_id: major.id,
        title: link.title || link.url,
        url: link.url,
        source_type: link.sourceType ?? "其他",
        notes: link.notes ?? null,
      })),
    );
    if (insertLinkError) throw insertLinkError;
  }

  return { ...major, id: data.id, createdAt: data.created_at };
};

export const deleteCloudMajor = async (supabase: Client, userId: string, major: Major) => {
  const filePaths = major.images.map((image) => image.filePath).filter(Boolean) as string[];
  if (filePaths.length) await supabase.storage.from("user-uploads").remove(filePaths);
  await supabase.from("attachments").delete().eq("user_id", userId).eq("entity_type", "major").eq("entity_id", major.id);
  await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "major").eq("entity_id", major.id);
  const { error } = await supabase.from("majors").delete().eq("user_id", userId).eq("id", major.id);
  if (error) throw error;
};

export const uploadMajorImages = async (supabase: Client, userId: string, majorId: string, files: File[]) => {
  for (const file of files) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const safeName = `${makeId()}.${ext}`;
    const filePath = `${userId}/major/${majorId}/${safeName}`;
    const { error: uploadError } = await supabase.storage.from("user-uploads").upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { error: insertError } = await supabase.from("attachments").insert({
      user_id: userId,
      entity_type: "major",
      entity_id: majorId,
      file_name: file.name,
      file_path: filePath,
      public_url: null,
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (insertError) throw insertError;
  }
};

export const deleteMajorImage = async (supabase: Client, userId: string, image: ImageItem) => {
  if (image.filePath) {
    const { error: storageError } = await supabase.storage.from("user-uploads").remove([image.filePath]);
    if (storageError) throw storageError;
  }
  const { error } = await supabase.from("attachments").delete().eq("user_id", userId).eq("id", image.id);
  if (error) throw error;
};
