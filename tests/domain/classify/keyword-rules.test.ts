import { describe, it, expect } from "vitest";
import { classifyArticle } from "@/domain/classify/keyword-rules";

describe("classifyArticle", () => {
  describe("LLM topic", () => {
    it("classifies GPT-related articles", () => {
      const result = classifyArticle(
        "GPT-5: A New Era of Large Language Models",
        "OpenAI released GPT-5 with improved reasoning capabilities and larger token context windows.",
      );
      expect(result.topics).toContain("llm");
    });

    it("classifies articles mentioning Claude", () => {
      const result = classifyArticle(
        "Claude 4.5: Anthropic's Latest Model",
        "Claude 4.5 introduces significant improvements in reasoning and safety.",
      );
      expect(result.topics).toContain("llm");
    });

    it("classifies articles about LLMs in general", () => {
      const result = classifyArticle(
        "Understanding Transformers in LLMs",
        "Transformer architecture is the foundation of modern large language models like LLaMA and Mistral.",
      );
      expect(result.topics).toContain("llm");
    });

    it("classifies articles about prompts and tokens", () => {
      const result = classifyArticle(
        "Optimizing Prompt Engineering for Better Results",
        "Understanding token limits and prompt structure is essential for working with Gemini and ChatGPT.",
      );
      expect(result.topics).toContain("llm");
    });

    it("does not accidentally classify unrelated content", () => {
      const result = classifyArticle(
        "Company Meeting Notes",
        "We discussed the quarterly results and upcoming product launches.",
      );
      expect(result.topics).not.toContain("llm");
    });
  });

  describe("Python topic", () => {
    it("classifies Python release articles", () => {
      const result = classifyArticle(
        "Python 3.13: New Features and Improvements",
        "The latest Python release includes significant performance improvements and new syntax features.",
      );
      expect(result.topics).toContain("python");
    });

    it("classifies Django articles", () => {
      const result = classifyArticle(
        "Building REST APIs with Django",
        "Django 5.0 introduces new ORM features and improved async views.",
      );
      expect(result.topics).toContain("python");
    });

    it("classifies FastAPI articles", () => {
      const result = classifyArticle(
        "FastAPI Performance Tuning",
        "FastAPI continues to be one of the fastest Python web frameworks available.",
      );
      expect(result.topics).toContain("python");
    });

    it("classifies type hinting articles", () => {
      const result = classifyArticle(
        "Type Hinting Best Practices",
        "Using mypy for static type checking in Python projects improves code quality.",
      );
      expect(result.topics).toContain("python");
    });

    it("classifies data science Python articles", () => {
      const result = classifyArticle(
        "Data Analysis with Pandas and NumPy",
        "Pandas and NumPy remain essential tools for Python data scientists.",
      );
      expect(result.topics).toContain("python");
    });
  });

  describe("Agentic topic", () => {
    it("classifies AI agent articles", () => {
      const result = classifyArticle(
        "Building Autonomous AI Agents with Function Calling",
        "Learn how to build multi-agent systems that use tool calling and chain of thought reasoning.",
      );
      expect(result.topics).toContain("agentic");
    });

    it("classifies RAG articles", () => {
      const result = classifyArticle(
        "Retrieval Augmented Generation: A Practical Guide",
        "RAG combines retrieval with generation for more accurate AI responses.",
      );
      expect(result.topics).toContain("agentic");
    });

    it("classifies agentic pattern articles", () => {
      const result = classifyArticle(
        "Agentic Design Patterns for AI Applications",
        "Autonomous agents using reasoning and tool use are transforming how we build AI systems.",
      );
      expect(result.topics).toContain("agentic");
    });
  });

  describe("Deployment topic", () => {
    it("classifies Kubernetes deployment articles", () => {
      const result = classifyArticle(
        "Deploying Microservices on Kubernetes with Docker",
        "A comprehensive guide to container orchestration on AWS using Kubernetes and Helm charts.",
      );
      expect(result.topics).toContain("deployment");
    });

    it("classifies CI/CD articles", () => {
      const result = classifyArticle(
        "Setting up CI/CD Pipelines with GitHub Actions",
        "Automate your deployment pipeline with GitHub Actions and Docker containers.",
      );
      expect(result.topics).toContain("deployment");
    });

    it("classifies cloud deployment articles", () => {
      const result = classifyArticle(
        "Scaling Applications on AWS with Terraform",
        "Deploy infrastructure as code on AWS cloud using Terraform and serverless architecture.",
      );
      expect(result.topics).toContain("deployment");
    });

    it("classifies general DevOps infrastructure articles", () => {
      const result = classifyArticle(
        "Azure vs GCP: Cloud Provider Comparison",
        "Comparing cloud services and deployment options for modern applications.",
      );
      expect(result.topics).toContain("deployment");
    });
  });

  describe("Architecture topic", () => {
    it("classifies event-driven architecture articles", () => {
      const result = classifyArticle(
        "Event-Driven Architecture: CQRS and Domain-Driven Design",
        "Using hexagonal architecture and dependency injection for clean microservice boundaries.",
      );
      expect(result.topics).toContain("architecture");
    });

    it("classifies API design articles", () => {
      const result = classifyArticle(
        "REST API Design Best Practices",
        "Designing clean REST APIs with proper resource modeling and GraphQL alternatives.",
      );
      expect(result.topics).toContain("architecture");
    });

    it("classifies SOLID principles articles", () => {
      const result = classifyArticle(
        "Applying SOLID Principles in Microservices",
        "System design with dependency injection and clean architecture patterns.",
      );
      expect(result.topics).toContain("architecture");
    });
  });

  describe("ML topic", () => {
    it("classifies machine learning articles", () => {
      const result = classifyArticle(
        "Introduction to Deep Learning with Neural Networks",
        "Machine learning and artificial intelligence are transforming computer vision and NLP.",
      );
      expect(result.topics).toContain("ml");
    });

    it("classifies training and inference articles", () => {
      const result = classifyArticle(
        "Optimizing Model Training with Gradient Descent",
        "Training neural networks requires careful tuning of hyperparameters and back propagation.",
      );
      expect(result.topics).toContain("ml");
    });

    it("classifies dataset and supervised learning articles", () => {
      const result = classifyArticle(
        "Supervised vs Unsupervised Learning",
        "Understanding dataset preparation for supervised and reinforcement learning models.",
      );
      expect(result.topics).toContain("ml");
    });
  });

  describe("DevOps topic", () => {
    it("classifies DevOps pipeline articles", () => {
      const result = classifyArticle(
        "Building a DevOps Pipeline from Scratch",
        "Implement CI/CD with monitoring and observability using Prometheus and Grafana.",
      );
      expect(result.topics).toContain("devops");
    });

    it("classifies observability articles", () => {
      const result = classifyArticle(
        "Observability with Datadog and Sentry",
        "Logging, alerting, and incident response are critical for site reliability engineering.",
      );
      expect(result.topics).toContain("devops");
    });

    it("classifies SRE articles", () => {
      const result = classifyArticle(
        "Site Reliability Engineering Best Practices",
        "SRE teams use infrastructure as code with Terraform and Ansible for reliable deployments.",
      );
      expect(result.topics).toContain("devops");
    });
  });

  describe("General (fallback)", () => {
    it("assigns 'general' when no specific topic matches", () => {
      const result = classifyArticle(
        "Weekly Technology Roundup",
        "A summary of this week's most important technology news and updates.",
      );
      expect(result.topics).toContain("general");
    });

    it("does not classify general articles as specific topics", () => {
      const result = classifyArticle(
        "Company Announcement: New Office Opening",
        "We are excited to announce our new office in downtown San Francisco.",
      );
      expect(result.topics).toEqual(["general"]);
    });

    it("handles empty title and content gracefully", () => {
      const result = classifyArticle("", "");
      expect(result.topics).toContain("general");
      expect(result.scores["general"]).toBe(1);
    });

    it("handles non-technical content", () => {
      const result = classifyArticle(
        "Our Annual Charity Fundraiser",
        "Last weekend we raised over $50,000 for local community programs.",
      );
      expect(result.topics).toEqual(["general"]);
    });
  });

  describe("Multi-topic classification", () => {
    it("assigns multiple topics when relevant", () => {
      const result = classifyArticle(
        "Deploying LLM-Powered Applications with Python and Docker",
        "A guide to deploying large language model applications using Python microservices on Kubernetes.",
      );
      expect(result.topics.length).toBeGreaterThanOrEqual(2);
      expect(result.topics).toContain("llm");
      expect(result.topics).toContain("python");
    });

    it("classifies ML deployment articles with multiple topics", () => {
      const result = classifyArticle(
        "Deploying Machine Learning Models on AWS",
        "A guide to deploying trained ML models for inference using Docker containers on AWS.",
      );
      expect(result.topics.length).toBeGreaterThanOrEqual(2);
      expect(result.topics).toContain("ml");
      expect(result.topics).toContain("deployment");
    });

    it("classifies API architecture articles with multiple topics", () => {
      const result = classifyArticle(
        "GraphQL API Design for Microservices",
        "Best practices for API design, dependency injection, and event-driven architecture.",
      );
      expect(result.topics.length).toBeGreaterThanOrEqual(2);
      expect(result.topics).toContain("architecture");
    });

    it("does not include 'general' when other topics match", () => {
      const result = classifyArticle(
        "Python 3.13 Released",
        "The latest Python release includes significant performance improvements.",
      );
      expect(result.topics).toContain("python");
      expect(result.topics).not.toContain("general");
    });

    it("classifies DevOps + deployment overlapping articles", () => {
      const result = classifyArticle(
        "Kubernetes DevOps Pipeline with CI/CD",
        "Setting up monitoring and deployment pipelines for Kubernetes clusters.",
      );
      expect(result.topics).toContain("devops");
      expect(result.topics).toContain("deployment");
    });
  });

  describe("Score computation", () => {
    it("title matches give 3x weight vs content matches", () => {
      const result = classifyArticle(
        "Python 3.13 Released",
        "Some general content about technology news.",
      );
      // Title "Python" matches → +3
      // Content has no keyword match
      expect(result.scores["python"]).toBe(3);
    });

    it("title + content matches compound score correctly", () => {
      const result = classifyArticle(
        "Python 3.13 Released",
        "Python continues to be the most popular language.",
      );
      // Title "Python" matches → +3
      // Content "Python" match count=1 (<2 for boost) → +0
      // Total: 3
      expect(result.scores["python"]).toBe(3);
    });

    it("multiple keyword hits accumulate score", () => {
      const result = classifyArticle(
        "Django vs FastAPI: Python Web Framework Comparison",
        "Comparing Django and FastAPI for Python web development.",
      );
      // Title: django(3) + fastapi(3) + python(3) = 9
      // Content match count: 3 (django, fastapi, python each once) → boost +2
      // Total: 11
      const pythonScore = result.scores["python"];
      expect(pythonScore).toBe(11);
    });
  });

  describe("Return type", () => {
    it("returns both topics array and scores record", () => {
      const result = classifyArticle(
        "Understanding Transformers",
        "Transformer models are key to modern AI.",
      );
      expect(result).toHaveProperty("topics");
      expect(result).toHaveProperty("scores");
      expect(Array.isArray(result.topics)).toBe(true);
      expect(typeof result.scores).toBe("object");
    });

    it("all topics in topics array exist in scores", () => {
      const result = classifyArticle(
        "Deploying LLM-Powered Applications with Python and Docker",
        "A guide to deploying large language model applications.",
      );
      for (const topic of result.topics) {
        expect(result.scores[topic]).toBeDefined();
        expect(result.scores[topic]).toBeGreaterThan(0);
      }
    });
  });

  describe("Edge cases", () => {
    it("handles title-only classification", () => {
      const result = classifyArticle("GPT-5 Release Date Announced", "");
      expect(result.topics).toContain("llm");
    });

    it("handles content-only classification", () => {
      const result = classifyArticle("", "FastAPI is a modern Python web framework.");
      expect(result.topics).toContain("python");
    });

    it("handles very long content", () => {
      const longContent = "machine learning ".repeat(500);
      const result = classifyArticle("", longContent);
      expect(result.topics).toContain("ml");
    });

    it("handles mixed case keywords", () => {
      const result = classifyArticle(
        "OPENAI RELEASES NEW MODEL",
        "CHATGPT AND CLAUDE ARE LEADING AI ASSISTANTS.",
      );
      expect(result.topics).toContain("llm");
    });
  });
});
