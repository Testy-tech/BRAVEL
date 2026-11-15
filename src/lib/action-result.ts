export type ActionResult =
  | { status: "success"; message: string }
  | { status: "error"; message: string };

export const actionError = (message: string): ActionResult => ({ status: "error", message });
export const actionSuccess = (message: string): ActionResult => ({ status: "success", message });
