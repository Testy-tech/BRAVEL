import { notFound } from "next/navigation";

import { AskWorkspace } from "@/components/ask/ask-workspace";
import { aiConfig } from "@/config/ai";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { createClient } from "@/lib/supabase/server";
import { getChat, getMyChats } from "@/server/queries/chats";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

const suggestions = [
  "Can my landlord evict me without notice?",
  "How much rent can be asked in advance?",
  "Do I need a written tenancy agreement?",
  "Who inherits if there is no will?",
];

/** Loads the Ask page. Reads the session: render inside <Suspense>. */
export async function AskContent({ chatId, question }: { chatId: string | null; question: string | null }) {
  const profile = await requireProfile();
  const supabase = await createClient();
  const [chat, recent, jurisdictions, usage] = await Promise.all([
    chatId ? getChat(chatId) : Promise.resolve(null),
    getMyChats("client_qa", 8),
    getActiveJurisdictions(),
    supabase.rpc("chat_usage_today"),
  ]);
  if (chatId && (!chat || chat.mode !== "client_qa")) notFound();
  const label = (id: string | null) => (id ? formatJurisdictionLabel(jurisdictions, id) : null);

  return (
    <AskWorkspace
      key={chat?.id ?? "new"}
      chat={chat ? { id: chat.id, jurisdictionId: chat.jurisdictionId, jurisdictionLabel: label(chat.jurisdictionId), messages: chat.messages } : null}
      newChat={{ jurisdictionId: profile.defaultJurisdictionId, jurisdictionLabel: label(profile.defaultJurisdictionId) }}
      initialQuestion={question}
      usage={{ used: usage.data ?? 0, limit: aiConfig.dailyLimit.client_qa }}
      recent={recent.map((c) => ({ id: c.id, title: c.title }))}
      suggestions={suggestions}
    />
  );
}
