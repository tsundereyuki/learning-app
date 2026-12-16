import { and, asc, desc, eq, gt, lt } from "drizzle-orm";
import { buildSourceBlock } from "../ai/pipeline/generate.ts";
import { resolveSourceRefs, stripEmoji } from "../ai/pipeline/postprocess.ts";
import { SYSTEM_PROMPT_V1 } from "../ai/prompts/system.v1.ts";
import { buildChatTaskPrompt } from "../ai/prompts/tasks.v1.ts";
import { getGenerationProvider } from "../ai/providers/factory.ts";
import { type ChatOutput, ChatOutputSchema } from "../ai/schemas/chat.ts";
import { getDb, schema } from "../db/client.ts";
import { AppError } from "../lib/errors.ts";
import { generateId } from "../lib/ids.ts";
import { type ChunkItem, rankChunksBM25 } from "../processing/retrieval.ts";
import { checkAndIncrementChatQuota } from "./quota.ts";
import { pageLimit, parseDateCursor, truncateText } from "./serializers.ts";

type MessageRow = typeof schema.messages.$inferSelect;

function serializeMessage(m: MessageRow) {
  return {
    id: m.id,
    conversationId: m.conversationId,
    role: m.role as "user" | "assistant",
    content: m.content,
    grounding: m.grounding,
    citations: m.citations,
    suggestedFollowUps: m.suggestedFollowUps,
    clientMessageId: m.clientMessageId,
    createdAt: m.createdAt.toISOString(),
  };
}

export class ConversationService {
  public async createConversation(userId: string, title?: string, sourceId?: string | null) {
    const db = getDb();

    if (sourceId) {
      const [source] = await db
        .select()
        .from(schema.sources)
        .where(and(eq(schema.sources.id, sourceId), eq(schema.sources.userId, userId)));
      if (!source) {
        throw new AppError("NOT_FOUND", { message: "Source not found" });
      }
      if (source.status !== "ready" && source.status !== "partial") {
        throw new AppError("SOURCE_NOT_READY", { message: "Source is not ready for chat" });
      }
    }

    const [conv] = await db
      .insert(schema.conversations)
      .values({
        userId,
        sourceId: sourceId || null,
        title: title?.trim() || "",
      })
      .returning();

    return conv;
  }

  public async getConversation(userId: string, id: string) {
    const db = getDb();
    const [conv] = await db
      .select()
      .from(schema.conversations)
      .where(and(eq(schema.conversations.id, id), eq(schema.conversations.userId, userId)));

    if (!conv) {
      throw new AppError("NOT_FOUND", { message: "Conversation not found" });
    }

    return conv;
  }

  public async updateConversation(userId: string, id: string, title: string) {
    const db = getDb();
    const [updated] = await db
      .update(schema.conversations)
      .set({
        title: title.trim(),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.conversations.id, id), eq(schema.conversations.userId, userId)))
      .returning();

    if (!updated) {
      throw new AppError("NOT_FOUND", { message: "Conversation not found" });
    }

    return updated;
  }

  public async listConversations(params: {
    userId: string;
    sourceId?: string;
    limit?: number;
    cursor?: string;
  }) {
    const db = getDb();
    const limit = pageLimit(params.limit);

    const conditions = [eq(schema.conversations.userId, params.userId)];
    if (params.sourceId) {
      conditions.push(eq(schema.conversations.sourceId, params.sourceId));
    }
    if (params.cursor) {
      conditions.push(lt(schema.conversations.updatedAt, parseDateCursor(params.cursor)));
    }

    const convs = await db
      .select()
      .from(schema.conversations)
      .where(and(...conditions))
      .orderBy(desc(schema.conversations.updatedAt))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    if (convs.length > limit) {
      convs.pop();
      nextCursor = convs[convs.length - 1].updatedAt.toISOString();
    }

    // Attach lastMessagePreview
    const items = await Promise.all(
      convs.map(async (c) => {
        const [lastMsg] = await db
          .select({ content: schema.messages.content })
          .from(schema.messages)
          .where(eq(schema.messages.conversationId, c.id))
          .orderBy(desc(schema.messages.createdAt))
          .limit(1);

        return {
          id: c.id,
          title: c.title,
          sourceId: c.sourceId,
          lastMessagePreview: lastMsg?.content ? truncateText(lastMsg.content, 100) : null,
          createdAt: c.createdAt.toISOString(),
          updatedAt: c.updatedAt.toISOString(),
        };
      }),
    );

    return { items, nextCursor };
  }

  public async deleteConversation(userId: string, id: string) {
    await this.getConversation(userId, id); // Verify ownership
    // Messages cascade with the conversation.
    await getDb()
      .delete(schema.conversations)
      .where(and(eq(schema.conversations.id, id), eq(schema.conversations.userId, userId)));
  }

  public async listMessages(params: {
    userId: string;
    conversationId: string;
    limit?: number;
    cursor?: string;
  }) {
    const { userId, conversationId } = params;
    await this.getConversation(userId, conversationId); // Verify ownership

    const db = getDb();
    const limit = pageLimit(params.limit);
    const conditions = [eq(schema.messages.conversationId, conversationId)];

    if (params.cursor) {
      conditions.push(lt(schema.messages.createdAt, parseDateCursor(params.cursor)));
    }

    const msgs = await db
      .select()
      .from(schema.messages)
      .where(and(...conditions))
      .orderBy(desc(schema.messages.createdAt))
      .limit(limit + 1);

    let nextCursor: string | null = null;
    if (msgs.length > limit) {
      msgs.pop();
      nextCursor = msgs[msgs.length - 1].createdAt.toISOString();
    }

    return { items: msgs.map(serializeMessage), nextCursor };
  }

  /** Returns the stored user message with `clientMessageId` and the reply that followed it. */
  private async findExchange(conversationId: string, clientMessageId: string) {
    if (!clientMessageId) return null;
    const db = getDb();
    const [userMessage] = await db
      .select()
      .from(schema.messages)
      .where(
        and(
          eq(schema.messages.conversationId, conversationId),
          eq(schema.messages.clientMessageId, clientMessageId),
        ),
      )
      .limit(1);
    if (!userMessage) return null;

    const [assistantMessage] = await db
      .select()
      .from(schema.messages)
      .where(
        and(
          eq(schema.messages.conversationId, conversationId),
          eq(schema.messages.role, "assistant"),
          gt(schema.messages.createdAt, userMessage.createdAt),
        ),
      )
      .orderBy(asc(schema.messages.createdAt))
      .limit(1);
    if (!assistantMessage) return null;

    return {
      userMessage: serializeMessage(userMessage),
      assistantMessage: serializeMessage(assistantMessage),
    };
  }

  public async sendMessage(params: {
    userId: string;
    conversationId: string;
    content: string;
    clientMessageId: string;
    language?: "auto" | "th" | "en";
    level?: string;
  }) {
    const { userId, conversationId, content, clientMessageId, language, level } = params;
    const db = getDb();

    // 1. Consent check
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
    if (!user || !user.consentVersion) {
      throw new AppError("CONSENT_REQUIRED", { message: "AI processing consent required" });
    }

    // 2. Load conversation
    const conv = await this.getConversation(userId, conversationId);

    // A retried send (same clientMessageId) replays the stored exchange instead of asking the
    // model again and charging quota twice.
    const replay = await this.findExchange(conversationId, clientMessageId);
    if (replay) return replay;

    // 3. Quota check
    await checkAndIncrementChatQuota(userId);

    // 4. Fetch context: source chunks and conversation history
    let sourceContext = "";
    const chunksMap = new Map<string, ChunkItem>();

    if (conv.sourceId) {
      const [source] = await db
        .select()
        .from(schema.sources)
        .where(eq(schema.sources.id, conv.sourceId));

      if (source && (source.status === "ready" || source.status === "partial")) {
        const rawChunks = await db
          .select()
          .from(schema.sourceChunks)
          .where(eq(schema.sourceChunks.sourceId, conv.sourceId))
          .orderBy(asc(schema.sourceChunks.idx));

        const allChunks: ChunkItem[] = rawChunks.map((c) => ({
          id: `c${c.idx}`,
          index: c.idx,
          page: c.page,
          text: c.text,
          charCount: c.charCount,
        }));

        for (const c of allChunks) {
          chunksMap.set(c.id, c);
        }

        const ranked = rankChunksBM25(content, allChunks, 6);
        sourceContext = buildSourceBlock(source.title, source.language, ranked);
      }
    }

    // Load last 12 messages
    const recentMsgs = await db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.conversationId, conversationId))
      .orderBy(desc(schema.messages.createdAt))
      .limit(12);

    const historyAsc = recentMsgs.reverse();
    const historyText = historyAsc
      .map((m) => `${m.role === "user" ? "Student" : "Nong Tiw"}: ${m.content}`)
      .join("\n\n");

    const resolvedLang = language || "auto";
    const resolvedLevel = level || "general";

    const taskPrompt = buildChatTaskPrompt({
      language: resolvedLang,
      level: resolvedLevel,
    });

    const userPrompt = [
      sourceContext ? sourceContext : "",
      historyText ? `CONVERSATION HISTORY:\n${historyText}` : "",
      `CURRENT STUDENT MESSAGE: ${content}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const provider = getGenerationProvider();
    const abortController = new AbortController();
    const timer = setTimeout(() => abortController.abort(), 60000);

    let chatResult: ChatOutput;
    try {
      const res = await provider.generateJson<ChatOutput>(
        {
          system: `${SYSTEM_PROMPT_V1}\n\n${taskPrompt}`,
          user: userPrompt,
          schema: ChatOutputSchema,
          schemaName: "ChatOutput",
          temperature: 0.6,
        },
        { signal: abortController.signal },
      );
      chatResult = {
        ...res.data,
        answer: stripEmoji(res.data.answer ?? "").trim(),
        suggestedFollowUps: (res.data.suggestedFollowUps ?? [])
          .map((followUp) => stripEmoji(followUp).trim())
          .filter(Boolean),
      };
    } finally {
      clearTimeout(timer);
    }

    // Post-process citations
    const citations = resolveSourceRefs(
      (chatResult.usedChunkIds ?? []).map((cid) => ({ chunkId: cid, page: null, quote: null })),
      chunksMap,
    );

    // Persist user and assistant message in ONE transaction
    const userMsgId = generateId();
    const assistantMsgId = generateId();
    const now = new Date();

    const newTitle = conv.title || truncateText(content.trim(), 40).trim();

    const concurrent = await db.transaction(async (tx) => {
      // The conversation may have been deleted while the model was answering.
      const [current] = await tx
        .select({ id: schema.conversations.id })
        .from(schema.conversations)
        .where(
          and(eq(schema.conversations.id, conversationId), eq(schema.conversations.userId, userId)),
        );
      if (!current) {
        throw new AppError("NOT_FOUND", { message: "Conversation not found" });
      }
      // A concurrent retry of the same send finished first: return its exchange.
      const stored = await this.findExchange(conversationId, clientMessageId);
      if (stored) return stored;

      await tx.insert(schema.messages).values({
        id: userMsgId,
        conversationId,
        userId,
        role: "user",
        content,
        grounding: null,
        citations: [],
        suggestedFollowUps: [],
        clientMessageId,
        createdAt: now,
      });

      await tx.insert(schema.messages).values({
        id: assistantMsgId,
        conversationId,
        userId,
        role: "assistant",
        content: chatResult.answer,
        grounding: chatResult.grounding,
        citations,
        suggestedFollowUps: chatResult.suggestedFollowUps || [],
        clientMessageId: null,
        createdAt: new Date(now.getTime() + 100),
      });

      await tx
        .update(schema.conversations)
        .set({
          title: newTitle,
          updatedAt: new Date(),
        })
        .where(eq(schema.conversations.id, conversationId));
      return null;
    });
    if (concurrent) return concurrent;

    return {
      userMessage: {
        id: userMsgId,
        conversationId,
        role: "user" as const,
        content,
        grounding: null,
        citations: [],
        suggestedFollowUps: [],
        clientMessageId,
        createdAt: now.toISOString(),
      },
      assistantMessage: {
        id: assistantMsgId,
        conversationId,
        role: "assistant" as const,
        content: chatResult.answer,
        grounding: chatResult.grounding,
        citations,
        suggestedFollowUps: chatResult.suggestedFollowUps || [],
        clientMessageId: null,
        createdAt: new Date(now.getTime() + 100).toISOString(),
      },
    };
  }
}

export const conversationService = new ConversationService();
