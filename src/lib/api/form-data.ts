export function optionalFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function optionalFormFile(formData: FormData, key: string) {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : undefined;
}

export function appendOptionalString(
  formData: FormData,
  key: string,
  value: string | undefined,
) {
  if (value !== undefined) formData.set(key, value);
}
