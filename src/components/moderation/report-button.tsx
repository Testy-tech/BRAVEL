"use client";
import { useState,useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitReport } from "@/server/actions/reports";
export function ReportButton({targetUser,message}:{targetUser?:string;message?:string}) {
 const [reason,setReason]=useState("");const [result,setResult]=useState("");const [pending,start]=useTransition();
 return <details className="text-sm text-ink"><summary className="cursor-pointer text-xs underline underline-offset-4">Report {message?"message":"profile"}</summary><form className="mt-3 flex flex-col gap-3 border bg-paper p-4" onSubmit={e=>{e.preventDefault();start(async()=>{const r=await submitReport({targetUser,message,reason});setResult(r.error ?? "Report sent to the moderation team.");});}}><label htmlFor={`report-${message ?? targetUser}`}>What happened? Please avoid unnecessary personal details.</label><Textarea id={`report-${message ?? targetUser}`} minLength={10} maxLength={2000} required value={reason} onChange={e=>setReason(e.target.value)} /><Button disabled={pending}>Send report</Button><p role="status">{result}</p></form></details>;
}
