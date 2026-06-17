import { SupabaseClient } from "@supabase/supabase-js";
import { City, ImageItem, LinkItem, LinkSourceType } from "../lib/types";
import { Database } from "../lib/database.types";
import { makeId } from "../lib/utils";

type Client = SupabaseClient<Database>;
type CityRow = Database["public"]["Tables"]["cities"]["Row"];
type LinkRow = Database["public"]["Tables"]["links"]["Row"];
type AttachmentRow = Database["public"]["Tables"]["attachments"]["Row"];

const toCity = async (supabase: Client, row: CityRow, links: LinkRow[], attachments: AttachmentRow[]): Promise<City> => {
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
    reasons: row.reason ?? "",
    worries: row.concerns ?? "",
    universities: row.representative_universities ?? "",
    interest: row.interest_score,
    tags: row.tags ?? [],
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

export const listCloudCities = async (supabase: Client, userId: string): Promise<City[]> => {
  const [{ data: cities, error: cityError }, { data: links, error: linkError }, { data: attachments, error: attachmentError }] =
    await Promise.all([
      supabase.from("cities").select("*").eq("user_id", userId).order("interest_score", { ascending: false }),
      supabase.from("links").select("*").eq("user_id", userId).eq("entity_type", "city"),
      supabase.from("attachments").select("*").eq("user_id", userId).eq("entity_type", "city"),
    ]);

  if (cityError) throw cityError;
  if (linkError) throw linkError;
  if (attachmentError) throw attachmentError;

  return Promise.all(
    (cities ?? []).map((city) =>
      toCity(
        supabase,
        city,
        (links ?? []).filter((link) => link.entity_id === city.id),
        (attachments ?? []).filter((attachment) => attachment.entity_id === city.id),
      ),
    ),
  );
};

export const saveCloudCity = async (supabase: Client, userId: string, city: City): Promise<City> => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("cities")
    .upsert({
      id: city.id,
      user_id: userId,
      name: city.name,
      reason: city.reasons,
      concerns: city.worries,
      representative_universities: city.universities,
      interest_score: city.interest,
      tags: city.tags,
      notes: city.notes,
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;

  const { error: deleteLinkError } = await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "city").eq("entity_id", city.id);
  if (deleteLinkError) throw deleteLinkError;

  const validLinks = city.links.filter((link) => link.url.trim());
  if (validLinks.length) {
    const { error: insertLinkError } = await supabase.from("links").insert(
      validLinks.map((link) => ({
        id: link.id,
        user_id: userId,
        entity_type: "city",
        entity_id: city.id,
        title: link.title || link.url,
        url: link.url,
        source_type: link.sourceType ?? "其他",
        notes: link.notes ?? null,
      })),
    );
    if (insertLinkError) throw insertLinkError;
  }

  return { ...city, id: data.id, createdAt: data.created_at, updatedAt: data.updated_at };
};

export const deleteCloudCity = async (supabase: Client, userId: string, city: City) => {
  const filePaths = city.images.map((image) => image.filePath).filter(Boolean) as string[];
  if (filePaths.length) {
    await supabase.storage.from("user-uploads").remove(filePaths);
  }
  await supabase.from("attachments").delete().eq("user_id", userId).eq("entity_type", "city").eq("entity_id", city.id);
  await supabase.from("links").delete().eq("user_id", userId).eq("entity_type", "city").eq("entity_id", city.id);
  const { error } = await supabase.from("cities").delete().eq("user_id", userId).eq("id", city.id);
  if (error) throw error;
};

export const uploadCityImages = async (supabase: Client, userId: string, cityId: string, files: File[]) => {
  for (const file of files) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const safeName = `${makeId()}.${ext}`;
    const filePath = `${userId}/city/${cityId}/${safeName}`;
    const { error: uploadError } = await supabase.storage.from("user-uploads").upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { error: insertError } = await supabase.from("attachments").insert({
      user_id: userId,
      entity_type: "city",
      entity_id: cityId,
      file_name: file.name,
      file_path: filePath,
      public_url: null,
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (insertError) throw insertError;
  }
};

export const deleteCityImage = async (supabase: Client, userId: string, image: ImageItem) => {
  if (image.filePath) {
    const { error: storageError } = await supabase.storage.from("user-uploads").remove([image.filePath]);
    if (storageError) throw storageError;
  }
  const { error } = await supabase.from("attachments").delete().eq("user_id", userId).eq("id", image.id);
  if (error) throw error;
};
