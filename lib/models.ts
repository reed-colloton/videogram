// The same allowlists drive the picker and the server-side request validation.
export const SCRIPT_MODELS = [
  { value: 'google/gemini-4-neon', label: 'Gemini 4 Neon' },
  { value: 'google/gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
] as const;
export const IMAGE_MODELS = [
  { value: 'google/gemini-nano-banana-3', label: 'Nano Banana 3' },
  { value: 'openai/gpt-image-2', label: 'GPT Image 2' },
] as const;

export function selectedModel<T extends string>(
  options: readonly { value: T }[],
  value: unknown,
): T {
  const choice = options.find((option) => option.value === value);
  if (!choice) throw new Error('Choose a supported model.');
  return choice.value;
}
