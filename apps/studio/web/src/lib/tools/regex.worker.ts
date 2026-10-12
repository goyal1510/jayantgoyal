import { matchRegex } from "./regex-matching";

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<{ pattern: string; text: string; flags: string }>) => void) | null;
  postMessage: (message: unknown) => void;
};
// Worker termination from the UI bounds catastrophic-backtracking time.
scope.onmessage = event => {
  try { scope.postMessage({ ...matchRegex(event.data.pattern, event.data.text, event.data.flags), error: "" }); }
  catch { scope.postMessage({ matches: [], truncated: false, error: "Invalid regular expression or flags." }); }
};
