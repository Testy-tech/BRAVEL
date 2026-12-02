export const SIDEBAR_STORAGE_KEY = "ofin:sidebar";

/** Runs before paint so a collapsed sidebar doesn't flash open. Keep it tiny. */
export const sidebarBootScript = `try{if(localStorage.getItem("${SIDEBAR_STORAGE_KEY}")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`;
