import type { SendMessageInput } from "@/features/messaging/types";
import { appendOptionalString, optionalFormString } from "@/lib/api/form-data";

export function messageInputFromFormData(formData: FormData) {
  return {
    content: optionalFormString(formData, "content"),
    receiver_id: optionalFormString(formData, "receiver_id"),
    files: formData
      .getAll("files")
      .filter((value): value is File => value instanceof File && value.size > 0),
  };
}

export function messageInputToFormData(input: SendMessageInput) {
  const formData = new FormData();
  appendOptionalString(formData, "content", input.content);
  appendOptionalString(formData, "receiver_id", input.receiver_id);
  for (const file of input.files ?? []) formData.append("files", file, file.name);
  return formData;
}
