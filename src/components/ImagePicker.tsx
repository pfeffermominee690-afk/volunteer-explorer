import { ImagePlus, Trash2 } from "lucide-react";
import { ImageItem } from "../lib/types";
import { readFilesAsImages } from "../lib/utils";
import { Button } from "./ui";

type Props = {
  images: ImageItem[];
  onChange: (images: ImageItem[]) => void;
  onUploadFiles?: (files: File[]) => Promise<void>;
  onDeleteImage?: (image: ImageItem) => Promise<void>;
};

const allowedImageTypes = ["image/png", "image/jpeg", "image/webp"];
const maxImageSize = 5 * 1024 * 1024;

const validateFiles = (files: File[]) => {
  const invalidType = files.find((file) => !allowedImageTypes.includes(file.type));
  if (invalidType) return `只支持 PNG、JPG、WEBP 图片：${invalidType.name}`;
  const tooLarge = files.find((file) => file.size > maxImageSize);
  if (tooLarge) return `单张图片不能超过 5MB：${tooLarge.name}`;
  return "";
};

export function ImagePicker({ images, onChange, onUploadFiles, onDeleteImage }: Props) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-sm font-medium text-slate-700">图片或截图</span>
          <p className="mt-1 text-xs text-slate-500">支持 PNG、JPG、WEBP，单张不超过 5MB。</p>
        </div>
        <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-teal-800 ring-1 ring-teal-200 transition hover:bg-teal-50">
          <ImagePlus className="size-4" />
          上传图片
          <input
            className="sr-only"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            onChange={async (event) => {
              const files = Array.from(event.target.files ?? []);
              const error = validateFiles(files);
              if (error) {
                window.alert(error);
                event.target.value = "";
                return;
              }
              try {
                if (onUploadFiles) {
                  await onUploadFiles(files);
                } else {
                  const next = await readFilesAsImages(event.target.files);
                  onChange([...images, ...next]);
                }
              } catch (uploadError) {
                window.alert(uploadError instanceof Error ? uploadError.message : "图片上传失败，请稍后重试");
              } finally {
                event.target.value = "";
              }
            }}
          />
        </label>
      </div>
      {images.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => (
            <figure key={image.id} className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white">
              <img src={image.dataUrl} alt={image.name} className="aspect-[4/3] w-full object-cover" />
              <figcaption className="truncate px-3 py-2 text-xs text-slate-500">{image.name}</figcaption>
              <Button
                variant="danger"
                className="absolute right-2 top-2 min-h-8 px-2 opacity-95"
                onClick={async () => {
                  if (onDeleteImage) await onDeleteImage(image);
                  else onChange(images.filter((item) => item.id !== image.id));
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </figure>
          ))}
        </div>
      ) : (
        <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">可以上传城市照片、院校截图、招生信息截图或灵感图。</p>
      )}
    </div>
  );
}
