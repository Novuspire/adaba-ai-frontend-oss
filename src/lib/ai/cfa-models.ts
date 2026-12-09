export const CFA_ANSWER_MODELS = [
  "bedrock-amazon-nova-lite-v1-0",
  "bedrock-amazon-nova-pro-v1-0",
  "bedrock-zai-glm-5",
  "bedrock-openai-gpt-oss-120b-1-0",
  "bedrock-deepseek-v3-2",
  "bedrock-qwen-qwen3-235b-a22b-2507-v1-0",
  "bedrock-mistral-mistral-large-2402-v1-0",
] as const;

export const CFA_MODEL_LABELS: Record<(typeof CFA_ANSWER_MODELS)[number], string> = {
  "bedrock-amazon-nova-lite-v1-0": "Amazon Nova Lite",
  "bedrock-amazon-nova-pro-v1-0": "Amazon Nova Pro",
  "bedrock-zai-glm-5": "GLM-5",
  "bedrock-openai-gpt-oss-120b-1-0": "GPT OSS 120B",
  "bedrock-deepseek-v3-2": "DeepSeek V3.2",
  "bedrock-qwen-qwen3-235b-a22b-2507-v1-0": "Qwen3 235B",
  "bedrock-mistral-mistral-large-2402-v1-0": "Mistral Large",
};
