import { verifyRawRedundancy } from "./native-engine.js";

self.onmessage = async ({ data }) => {
  try { self.postMessage(await verifyRawRedundancy(data.candidate, data.retained)); }
  catch { self.postMessage(false); }
};
