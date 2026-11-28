// @ts-check
import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";
import { DemoClient } from "./demo-client.js";

/**
 * The real Anthropic client, or the offline demo stand-in when no credentials exist.
 * `new Anthropic()` resolves ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN or an
 * `ant auth login` profile on its own.
 * @returns {Anthropic}
 */
export function createClient() {
  if (config.demo) return /** @type {Anthropic} */ (/** @type {unknown} */ (new DemoClient()));
  return new Anthropic();
}
