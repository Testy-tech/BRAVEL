import { aiConfig } from "@/config/ai";
import { titleFromQuestion, type ChatMode } from "@/lib/chat";
import { checkAdvice } from "@/lib/ai/advice-check";
import { anonymise, deanonymise } from "@/lib/ai/anonymise";
import { guessPracticeArea } from "@/lib/ai/practice-area-guess";
import { clientSystemPrompt, researchSystemPrompt } from "@/lib/ai/prompts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { chatRequestSchema } from "@/lib/validation/chat";
import { runChatTurn, type ChatStreamEvent } from "@/server/ai/chat-pipeline";

const json = (status: number, message: string) => Response.json({ error: message }, { status });

function modeForRole(role: string): ChatMode | null {
  if (role === "lawyer" || role === "firm_admin" || role === "platform_admin") return "research";
  if (role === "client") return "client_qa";
  return null;
}

/**
 * POST /api/chat: one question in, a stream of newline-delimited JSON events out.
 * Session → role → daily limit → body → chat ownership, then the pipeline.
 */
export async function POST(request: Request): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return json(401, "Please sign in again.");

  const { data: profile } = await supabase.from("profiles").select("id, role, full_name, is_blocked").eq("id", user.id).single();
  const mode = profile ? modeForRole(profile.role) : null;
  if (!profile || profile.is_blocked || !mode) return json(403, "This feature isn't available for your account.");

  const { data: used } = await supabase.rpc("chat_usage_today");
  if ((used ?? 0) >= aiConfig.dailyLimit[mode]) {
    return json(429, `You've reached today's limit of ${aiConfig.dailyLimit[mode]} questions. It resets at midnight UTC.`);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, "Invalid request.");
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return json(422, parsed.error.issues[0]?.message ?? "Check your question.");
  // Client mode: personal details never leave the server. The anonymised text is what gets
  // stored and sent; the map exists only for this request, to show the client their own words.
  const anon = mode === "client_qa" ? anonymise(parsed.data.question, { userName: profile.full_name }) : null;
  const question = anon?.text ?? parsed.data.question;
  const map = anon?.map ?? {};
  const removed = Object.keys(map).length;

  // Existing chat: RLS returns it only to its owner. New chat: created under RLS (role checked there).
  let chatId = parsed.data.chatId;
  let jurisdictionId = parsed.data.jurisdictionId;
  let title = titleFromQuestion(question);
  let created = false;
  if (chatId) {
    const { data: chat } = await supabase.from("chats").select("id, title, mode, jurisdiction_id").eq("id", chatId).maybeSingle();
    if (!chat || chat.mode !== mode) return json(404, "We could not find that chat.");
    jurisdictionId = chat.jurisdiction_id;
    title = chat.title;
  } else {
    const { data: chat, error } = await supabase
      .from("chats")
      .insert({ jurisdiction_id: jurisdictionId, mode, title })
      .select("id")
      .single();
    if (error || !chat) return json(400, "We could not start a chat for that jurisdiction.");
    chatId = chat.id;
    created = true;
  }

  const reservation = await createAdminClient().rpc("reserve_ai_turn", { p_user: user.id, p_kind: mode, p_limit: aiConfig.dailyLimit[mode] });
  if (reservation.error) return json(503, "Could not check usage. Please try again later.");
  if (!reservation.data) return json(429, "You have reached today's question limit.");

  // History before this question, then the question itself (server-written).
  const admin = createAdminClient();
  const { data: earlier } = await supabase
    .from("chat_messages")
    .select("role, content, status")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true });
  const history = (earlier ?? []).filter((m) => m.status === "ok" || m.role === "user").map((m) => ({ role: m.role, content: m.content }));
  const { error: insertError } = await admin.from("chat_messages").insert({ chat_id: chatId, role: "user", content: question });
  if (insertError) return json(500, "We could not save your question. Please try again.");

  const finalChatId = chatId;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      // Deltas may split a placeholder ("[NAME_" + "1]"): hold back an unfinished one.
      let pending = "";
      const emit = (event: ChatStreamEvent) => {
        if (mode !== "client_qa") return send(event);
        if (event.type === "delta") {
          pending += event.text;
          const open = pending.lastIndexOf("[");
          const cut = open !== -1 && !pending.includes("]", open) && pending.length - open < 16 ? open : pending.length;
          const ready = pending.slice(0, cut);
          pending = pending.slice(cut);
          if (ready) send({ type: "delta", text: deanonymise(ready, map) });
          return;
        }
        if (event.type === "done") {
          const content = deanonymise(event.message.content, map);
          const practiceArea = event.message.status === "ok" ? guessPracticeArea(`${parsed.data.question}\n${content}`) : guessPracticeArea(parsed.data.question);
          return send({ ...event, message: { ...event.message, content }, practiceArea });
        }
        send(event);
      };
      try {
        if (created) emit({ type: "chat", chatId: finalChatId, title });
        if (removed > 0) emit({ type: "anonymised", count: removed });
        await runChatTurn({
          usageId: reservation.data,
          chatId: finalChatId,
          userId: profile.id,
          mode,
          jurisdictionId,
          question,
          history,
          systemPrompt: mode === "client_qa" ? clientSystemPrompt : researchSystemPrompt,
          postCheck:
            mode === "client_qa"
              ? (text) => {
                  const result = checkAdvice(text);
                  if (result.hits.length) console.warn("[chat] advice phrasing rewritten", result.hits);
                  return result.text;
                }
              : undefined,
          emit,
        });
      } catch (error) {
        console.error("[chat] turn failed", error instanceof Error ? error.message : error);
        emit({ type: "error", message: "Something went wrong. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
