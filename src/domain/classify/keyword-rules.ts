import type { Topic } from "@/domain/entities";

export interface ClassificationResult {
  topics: Topic[];
  scores: Record<Topic, number>;
}

interface Rule {
  keywords: string[];
  patterns: RegExp[];
  weight: number;
}

const RULES: Record<string, Rule> = {
  llm: {
    keywords: [
      "gpt",
      "large language model",
      "llm",
      "language model",
      "chatgpt",
      "claude",
      "gemini",
      "llama",
      "mistral",
      "openai",
      "anthropic",
      "token",
      "prompt",
      "context window",
      "long context",
      "multimodal",
      "instruction",
      "instruct",
      "pretrain",
      "pretraining",
      "rlhf",
      "human feedback",
      "preference tuning",
      "alignment",
      "safety",
      "text generation",
      "code generation",
      "code assistant",
      "reasoning model",
      "frontier model",
      "foundation model",
      "transformer architecture",
      "attention mechanism",
    ],
    patterns: [/\bgpt[- ]?\d+\b/i],
    weight: 1,
  },
  python: {
    keywords: [
      "python",
      "django",
      "flask",
      "fastapi",
      "pandas",
      "numpy",
      "pytorch",
      "tensorflow",
      "pypi",
      "pip",
      "type hint",
      "mypy",
      "asyncio",
      "virtualenv",
      "poetry",
      "rye",
    ],
    patterns: [],
    weight: 1,
  },
  agentic: {
    keywords: [
      "agent",
      "ai agent",
      "autonomous",
      "function calling",
      "tool use",
      "multi-agent",
      "agentic",
      "reasoning",
      "chain of thought",
      "rag",
      "retrieval augmented",
      "tool calling",
      "orchestration",
      "workflow",
      "copilot",
      "assistant",
    ],
    patterns: [/\bchain of thought\b/i],
    weight: 1,
  },
  deployment: {
    keywords: [
      "deploy",
      "kubernetes",
      "k8s",
      "docker",
      "container",
      "aws",
      "cloud",
      "azure",
      "gcp",
      "vercel",
      "ci/cd",
      "github action",
      "terraform",
      "helm",
      "serverless",
      "microservice",
      "load balance",
      "scaling",
      "devops",
      "sre",
    ],
    patterns: [/\bci\/cd\b/i, /\bload balanc(e|ing)\b/i],
    weight: 1,
  },
  architecture: {
    keywords: [
      "architecture",
      "design pattern",
      "microservice",
      "event-driven",
      "cqrs",
      "domain-driven",
      "ddd",
      "hexagonal",
      "clean architecture",
      "dependency injection",
      "solid",
      "rest",
      "graphql",
      "api design",
      "system design",
      "software design",
      "technical debt",
      "refactoring",
      "distributed system",
    ],
    patterns: [/\bevent.driven\b/i, /\bdomain.driven\b/i],
    weight: 1,
  },
  ml: {
    keywords: [
      "machine learning",
      "deep learning",
      "neural",
      "artificial intelligence",
      "dataset",
      "training",
      "model",
      "inference",
      "computer vision",
      "natural language",
      "nlp",
      "reinforcement learning",
      "supervised",
      "unsupervised",
      "gradient descent",
      "back propagation",
      "embedding",
      "multilingual",
      "multimodal",
      "parameter",
      "reranker",
      "fine tune",
      "finetune",
      "fine-tuning",
      "vision",
      "generative",
      "diffusion",
      "classification",
      "regression",
      "feature",
      "tokenizer",
      "pipeline",
      "benchmark",
      "state-of-the-art",
      "checkpoint",
      "weights",
      "transfer learning",
      "synthetic data",
      "self-supervised",
      "zero-shot",
      "few-shot",
      "sota",
      "hugging face",
      "transformers",
      "optimization",
      "loss function",
      "similarity",
      "retrieval",
      "semantic search",
      "data augmentation",
      "pruning",
      "quantization",
      "distillation",
      "attention",
      "backbone",
      "encoder",
      "decoder",
      "latent",
      "representation",
      "convolution",
      "tokenization",
      "fine-tuned",
      "pretrained",
    ],
    patterns: [],
    weight: 1,
  },
  devops: {
    keywords: [
      "devops",
      "ci/cd",
      "pipeline",
      "monitoring",
      "observability",
      "grafana",
      "prometheus",
      "datadog",
      "sentry",
      "logging",
      "alert",
      "incident response",
      "site reliability",
      "sre",
      "infrastructure as code",
      "terraform",
      "ansible",
      "opentelemetry",
    ],
    patterns: [/\bci\/cd\b/i],
    weight: 1,
  },
};

export function classifyArticle(title: string, content: string): ClassificationResult {
  const scores: Record<string, number> = {};
  const titleLower = title.toLowerCase();
  const contentLower = content.toLowerCase();

  for (const [topic, rule] of Object.entries(RULES)) {
    let score = 0;

    for (const keyword of rule.keywords) {
      if (titleLower.includes(keyword)) {
        score += rule.weight * 3;
      }
      if (contentLower.includes(keyword)) {
        score += rule.weight * 1;
      }
    }

    for (const pattern of rule.patterns) {
      if (pattern.test(titleLower)) {
        score += rule.weight * 3;
      }
      if (pattern.test(contentLower)) {
        score += rule.weight * 1;
      }
    }

    if (score > 0) {
      scores[topic] = score;
    }
  }

  const topics = Object.keys(scores) as Topic[];

  // Fallback: if nothing matched, assign 'general'
  if (topics.length === 0) {
    scores["general"] = 1;
    topics.push("general");
  }

  return { topics, scores: scores as Record<Topic, number> };
}
