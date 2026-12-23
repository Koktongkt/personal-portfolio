/** The journal is shown as markdown, or as a plain page for people who would rather just read. The choice is remembered. */
export const VIEW_KEY = "journal-view";
export const READER = "reader";

/** Runs before the page is drawn, so a remembered choice never flickers. */
export const VIEW_SCRIPT = `try{if(localStorage.getItem("${VIEW_KEY}")==="${READER}")document.documentElement.dataset.journal="${READER}"}catch(e){}`;
