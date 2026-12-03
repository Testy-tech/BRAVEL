"use client";
import { useState,useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteAccount } from "@/server/actions/account";
export function DataControls({email}:{email:string}) {
 const [value,setValue]=useState("");const [confirmed,setConfirmed]=useState(false);const [error,setError]=useState("");const [pending,start]=useTransition();
 return <div className="flex max-w-xl flex-col gap-6"><a className="link-underline w-fit" href="/api/account/export">Download my data</a><p className="text-sm text-ink/70">The JSON export includes your records and links to your uploaded files. Download links expire after one hour.</p><details className="border border-ink/20 p-5"><summary className="cursor-pointer">Delete my account</summary><form className="mt-5 flex flex-col gap-4" onSubmit={e=>{e.preventDefault();start(async()=>{const result=await deleteAccount({email:value,confirm:confirmed});setError(result.error);});}}><p>Deletion removes your profile, chats, drafts, uploads and connected conversations. The other party sees “Deleted user”. Unlinkable consent evidence is retained. This cannot be undone.</p><label htmlFor="delete-email">Type {email} to confirm</label><Input id="delete-email" type="email" value={value} onChange={e=>setValue(e.target.value)} autoComplete="off" required /><label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> I understand that deletion is permanent.</label><Button variant="destructive" disabled={pending || !confirmed || value.toLowerCase()!==email.toLowerCase()}>{pending?"Deleting…":"Permanently delete account"}</Button>{error?<p role="alert">{error}</p>:null}</form></details></div>;
}
