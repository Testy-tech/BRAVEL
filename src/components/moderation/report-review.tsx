"use client";
import { useState,useTransition } from "react";
import { moderateReport } from "@/server/actions/reports";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
export function ReportReview({id}:{id:string}) {
 const [message,setMessage]=useState("");const [pending,start]=useTransition();
 return <form className="mt-4 flex flex-col gap-3" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);start(async()=>{const r=await moderateReport({id,status:f.get("status"),reason:f.get("reason"),block:f.get("block")==="on"});setMessage(r.error ?? "Decision saved.");});}}><label>Decision<select name="status" className="ml-3 border bg-white p-2"><option value="reviewed">Reviewed</option><option value="dismissed">Dismissed</option><option value="actioned">Action taken</option></select></label><label htmlFor={`reason-${id}`}>Reason for decision</label><Textarea name="reason" id={`reason-${id}`} required minLength={10} maxLength={1000} /><label><input type="checkbox" name="block" /> Block this account from messaging and matching</label><Button disabled={pending}>Apply decision</Button><p role="status">{message}</p></form>;
}
