import { notFound } from "next/navigation";

import { ResearchWorkspace } from "@/components/research/research-workspace";
import { aiConfig } from "@/config/ai";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { createClient } from "@/lib/supabase/server";
import { getMyChats, getChat } from "@/server/queries/chats";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

const suggestions = [
  "Notice periods for a yearly tenant",
  "Recovery of premises procedure",
  "Governor's consent under the Land Use Act",
  "Limits on rent paid in advance",
];

/** Loads everything the research workspace needs. Reads the session: render inside <Suspense>. */
export async function ResearchContent({ chatId, question }: { chatId: string | null; question: string | null }) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const [chats, chat, jurisdictions, usage] = await Promise.all([
    getMyChats("research"),
    chatId ? getChat(chatId) : Promise.resolve(null),
    getActiveJurisdictions(),
    supabase.rpc("chat_usage_today"),
  ]);
  if (chatId && (!chat || chat.mode !== "research")) notFound();

  const label = (id: string | null) => (id ? formatJurisdictionLabel(jurisdictions, id) : null);

  return (
    <ResearchWorkspace
      key={chat?.id ?? "new"}
      chats={chats.map((c) => ({ id: c.id, title: c.title, jurisdictionLabel: label(c.jurisdictionId) }))}
      chat={chat ? { id: chat.id, title: chat.title, jurisdictionId: chat.jurisdictionId, jurisdictionLabel: label(chat.jurisdictionId), messages: chat.messages } : null}
      newChat={{ jurisdictionId: profile.defaultJurisdictionId, jurisdictionLabel: label(profile.defaultJurisdictionId) }}
      initialQuestion={question}
      usage={{ used: usage.data ?? 0, limit: aiConfig.dailyLimit.research }}
      suggestions={suggestions}
    />
  );
}
