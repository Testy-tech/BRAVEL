"use server";

import { z } from "zod";
import { refresh } from "next/cache";
import { after } from "next/server";

import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { consentWording } from "@/lib/consent";
import { rpcErrorMessage } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";
import {
  confirmConnectionSchema,
  idSchema,
  requestDetailsSchema,
  respondSchema,
  sendMoreSchema,
  submitRequestSchema,
} from "@/lib/validation/requests";
import { notifyConnectionConfirmed, notifyRequestAnswered, notifyRequestSent } from "@/server/notify";
import { findLawyers, type DirectoryLawyer } from "@/server/queries/directory";
import { requireProfile } from "@/server/queries/profile";

const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Please check the form.";

async function requireClient() {
  const profile = await requireProfile();
  if (profile.role !== "client") throw new Error("Only clients can do this.");
  return profile;
}

async function requireLawyer() {
  const profile = await requireProfile();
  if (profile.role !== "lawyer" && profile.role !== "firm_admin") throw new Error("Only lawyers can do this.");
  return profile;
}

export type ShortlistResult = { status: "success"; lawyers: DirectoryLawyer[] } | { status: "error"; message: string };

/** Step 2 of the request flow: who could take this matter. Nothing is stored yet. */
export async function previewShortlist(input: unknown, exclude: unknown = []): Promise<ShortlistResult> {
  await requireClient();
  const parsed = requestDetailsSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: firstIssue(parsed.error) };
  const excluded = z.array(idSchema).max(100).safeParse(exclude);
  if (!excluded.success) return { status: "error", message: "Invalid excluded lawyers." };
  const skip = new Set(excluded.data);
  const lawyers = await findLawyers({ jurisdictionId: parsed.data.jurisdictionId, practiceAreaId: parsed.data.practiceAreaId, limit: 5 + skip.size });
  return { status: "success", lawyers: lawyers.filter((l) => !skip.has(l.id)).slice(0, 5) };
}

export type SubmitResult = { status: "success"; requestId: string } | { status: "error"; message: string };

/** Creates and sends the request in one database call, after the client has consented. */
export async function submitRequest(input: unknown): Promise<SubmitResult> {
  await requireClient();
  const parsed = submitRequestSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: firstIssue(parsed.error) };
  const { details, lawyerIds } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_matter_request", {
    p_jurisdiction_id: details.jurisdictionId,
    p_practice_area_id: details.practiceAreaId,
    p_summary: details.summary,
    p_urgency: details.urgency,
    p_budget_range: details.budgetRange,
    p_lawyer_ids: lawyerIds,
    p_wording_version: consentWording.summary.version,
  });
  if (error || !data) return { status: "error", message: rpcErrorMessage(error, "We could not send your request. Please try again.") };

  after(() => notifyRequestSent(data, lawyerIds));
  return { status: "success", requestId: data };
}

/** Shares the client's Ask conversation with the request's lawyers (its own consent, chat_history). */
export async function shareChatWithRequest(requestId: unknown, chatId: unknown): Promise<ActionResult> {
  await requireClient();
  const r = idSchema.safeParse(requestId);
  const c = idSchema.safeParse(chatId);
  if (!r.success || !c.success) return actionError("We could not find that conversation.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("attach_chat_to_request", {
    p_request_id: r.data,
    p_chat_id: c.data,
    p_wording_version: consentWording.chatHistory.version,
  });
  if (error) return actionError(rpcErrorMessage(error, "We could not share the conversation."));
  return actionSuccess("Conversation shared.");
}

export async function sendToMoreLawyers(input: unknown): Promise<ActionResult> {
  await requireClient();
  const parsed = sendMoreSchema.safeParse(input);
  if (!parsed.success) return actionError(firstIssue(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_request", {
    p_request_id: parsed.data.requestId,
    p_lawyer_ids: parsed.data.lawyerIds,
    p_wording_version: consentWording.summary.version,
  });
  if (error) return actionError(rpcErrorMessage(error, "We could not send your request. Please try again."));
  after(() => notifyRequestSent(parsed.data.requestId, parsed.data.lawyerIds));
  refresh();
  return actionSuccess("Sent. We'll let you know when they reply.");
}

export type ConnectResult = { status: "success"; connectionId: string } | { status: "error"; message: string };

export async function confirmConnection(input: unknown): Promise<ConnectResult> {
  await requireClient();
  const parsed = confirmConnectionSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: firstIssue(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_connection", {
    p_recipient_id: parsed.data.recipientId,
    p_wording_version: consentWording.contactDetails.version,
  });
  if (error || !data) return { status: "error", message: rpcErrorMessage(error, "We could not connect you. Please try again.") };
  after(() => notifyConnectionConfirmed(data));
  return { status: "success", connectionId: data };
}

export async function withdrawRequest(requestId: unknown): Promise<ActionResult> {
  await requireClient();
  const id = idSchema.safeParse(requestId);
  if (!id.success) return actionError(firstIssue(id.error));
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_request", { p_request_id: id.data });
  if (error) return actionError(rpcErrorMessage(error, "We could not withdraw the request."));
  refresh();
  return actionSuccess("Request withdrawn. The lawyers can no longer see it.");
}

export async function withdrawConsent(consentId: unknown): Promise<ActionResult> {
  await requireClient();
  const id = idSchema.safeParse(consentId);
  if (!id.success) return actionError(firstIssue(id.error));
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_consent", { p_consent_id: id.data });
  if (error) return actionError(rpcErrorMessage(error, "We could not withdraw your consent."));
  refresh();
  return actionSuccess("Consent withdrawn. Access was removed straight away.");
}

export async function respondToRequest(input: unknown): Promise<ActionResult> {
  await requireLawyer();
  const parsed = respondSchema.safeParse(input);
  if (!parsed.success) return actionError(firstIssue(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_to_request", {
    p_recipient_id: parsed.data.recipientId,
    p_accept: parsed.data.accept,
    p_reason: parsed.data.reason || undefined,
  });
  if (error) return actionError(rpcErrorMessage(error, "We could not save your answer. Please try again."));
  after(() => notifyRequestAnswered(parsed.data.recipientId, parsed.data.accept));
  refresh();
  return actionSuccess(parsed.data.accept ? "Accepted. The client will be asked to confirm." : "Declined. Thank you for letting them know.");
}

export async function closeConnection(connectionId: unknown): Promise<ActionResult> {
  await requireProfile();
  const id = idSchema.safeParse(connectionId);
  if (!id.success) return actionError(firstIssue(id.error));
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_connection", { p_connection_id: id.data });
  if (error) return actionError(rpcErrorMessage(error, "We could not close this matter."));
  refresh();
  return actionSuccess("Matter closed.");
}
