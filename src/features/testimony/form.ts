import type { CreateTestimonyInput, UpdateTestimonyInput } from "@/features/testimony/types";
import { appendOptionalString, optionalFormFile, optionalFormString } from "@/lib/api/form-data";

export function testimonyInputFromFormData(formData: FormData) {
  return {
    media: optionalFormFile(formData, "media"),
    platform: optionalFormString(formData, "platform"),
    date: optionalFormString(formData, "date"),
    text: optionalFormString(formData, "text"),
    additional_context: optionalFormString(formData, "additional_context"),
  };
}

export function testimonyInputToFormData(
  input: CreateTestimonyInput | UpdateTestimonyInput,
) {
  const formData = new FormData();
  if (input.media) formData.set("media", input.media, input.media.name);
  appendOptionalString(formData, "platform", input.platform);
  appendOptionalString(formData, "date", input.date);
  appendOptionalString(formData, "text", input.text);
  appendOptionalString(formData, "additional_context", input.additional_context);
  return formData;
}
