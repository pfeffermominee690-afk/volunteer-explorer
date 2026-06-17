import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../lib/database.types";
import { ImageItem, LinkSourceType, Persona } from "../lib/types";
import { makeId } from "../lib/utils";

type Client = SupabaseClient<Database>;
type PersonaRow = Database["public"]["Tables"]["role_models"]["Row"];
type LinkRow = Database["public"]["Tables"]["links"]["Row"];
type AttachmentRow = Database["public"]["Tables"]["attachments"]["Row"];

const splitRelatedMajors = (value: string | null) => (value ? value.split(",").map((item) => item.trim()).filter(Boolean) : []);

const toPersona = async (supabase: Client, row: PersonaRow, links: LinkRow[], attachments: AttachmentRow[]): Promise<Persona> => {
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
    name: row.title,
    envyReason: row.reason ?? "",
    abilities: row.required_abilities ?? "",
    relatedMajorIds: splitRelatedMajors(row.related_majors),
    education: row.education_requirement ?? "",
    difficulty: row.difficulty ?? "",
    willingness: row.willingness_score,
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
  };
};

export const listCloudPersonas = async (supabase: Client, userId: string): Promise<Persona[]> => {
  const [{ data: personas, error: personaError }, { data: links, error: linkError }, { data: attachments, error: attachmentError }] =
    await Promise.all([
      supabase.from("role_models").select("*").eq("user_id", userId).order("willingness_score", { ascending: false }),
      supabase.from("links").select("*").eq("user_id", userId).eq("entity_type", "role_model"),
      supabase.from("attachments").select("*").eq("user_id", userId).eq("entity_type", "role_model"),
    ]);

  if (personaError) throw personaError;
  if (linkError) throw linkError;
  if (attachmentError) throw attachmentError;

  return Promise.all(
    (personas ?? []).map((persona) =>
      toPersona(
        supabase,
        persona,
        (links ?? []).filter((link) => link.entity_id === persona.id),
        (attachments ?? []).filter((attachment) => attachment.entity_id === persona.id),
      ),
    ),
  );
};

export const saveCloudPersona = async (supabase: Client, userId: string, persona: Persona): Promise<Persona> => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("role_models")
    .upsert({
      id: persona.id,
      user_id: userId,
      title: persona.name,
      reason: persona.envyReason,
      required_abilities: persona.abilities,
      related_majors: persona.relatedMajorIds.join(","),
      education_requirement: persona.education,
      difficulty: persona.difficulty,
      willingness_score: persona.willingness,
      notes: persona.notes,
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;

  const { error: deleteLinkError } = await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "role_model").eq("entity_id", persona.id);
  if (deleteLinkError) throw deleteLinkError;

  const validLinks = persona.links.filter((link) => link.url.trim());
  if (validLinks.length) {
    const { error: insertLinkError } = await supabase.from("links").insert(
      validLinks.map((link) => ({
        id: link.id,
        user_id: userId,
        entity_type: "role_model",
        entity_id: persona.id,
        title: link.title || link.url,
        url: link.url,
        source_type: link.sourceType ?? "其他",
        notes: link.notes ?? null,
      })),
    );
    if (insertLinkError) throw insertLinkError;
  }

  return { ...persona, id: data.id, createdAt: data.created_at };
};

export const deleteCloudPersona = async (supabase: Client, userId: string, persona: Persona) => {
  const filePaths = persona.images.map((image) => image.filePath).filter(Boolean) as string[];
  if (filePaths.length) await supabase.storage.from("user-uploads").remove(filePaths);
  await supabase.from("attachments").delete().eq("user_id", userId).eq("entity_type", "role_model").eq("entity_id", persona.id);
  await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "role_model").eq("entity_id", persona.id);
  const { error } = await supabase.from("role_models").delete().eq("user_id", userId).eq("id", persona.id);
  if (error) throw error;
};

export const uploadPersonaImages = async (supabase: Client, userId: string, personaId: string, files: File[]) => {
  for (const file of files) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const safeName = `${makeId()}.${ext}`;
    const filePath = `${userId}/role_model/${personaId}/${safeName}`;
    const { error: uploadError } = await supabase.storage.from("user-uploads").upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { error: insertError } = await supabase.from("attachments").insert({
      user_id: userId,
      entity_type: "role_model",
      entity_id: personaId,
      file_name: file.name,
      file_path: filePath,
      public_url: null,
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (insertError) throw insertError;
  }
};

export const deletePersonaImage = async (supabase: Client, userId: string, image: ImageItem) => {
  if (image.filePath) {
    const { error: storageError } = await supabase.storage.from("user-uploads").remove([image.filePath]);
    if (storageError) throw storageError;
  }
  const { error } = await supabase.from("attachments").delete().eq("user_id", userId).eq("id", image.id);
  if (error) throw error;
};
