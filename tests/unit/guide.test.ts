import { expect, test, vi } from "vitest";
import { guide } from "../../apps/cli/src/guide";
test.each(["openai", "claude"])(
	"opt-in %s selector sends labels only and rejects invented nodes",
	async (provider) => {
		const project = {
			provider,
			name: "private-project",
			files: 1,
			limited: false,
			nodes: [
				{
					name: "invoice",
					detail: "private-route",
					tags: ["private-tag"],
					kind: "module",
					links: [],
				},
			],
		};
		vi.stubEnv("BF_MODEL", "test-model");
		vi.stubEnv(
			provider === "claude" ? "BF_ANTHROPIC_KEY" : "BF_OPENAI_KEY",
			"test-key",
		);
		let reply = "0";
		const mock = vi.fn(async (_url: string, opts: RequestInit) => {
			expect(String(opts.body)).toContain("invoice");
			expect(String(opts.body)).not.toMatch(/private|test-key/);
			return Response.json(
				provider === "claude"
					? { content: [{ text: reply }] }
					: { output: [{ type: "message", content: [{ text: reply }] }] },
			);
		});
		vi.stubGlobal("fetch", mock);
		try {
			expect(await guide(project, "payment")).toBe(0);
			reply = "9";
			expect(await guide(project, "payment")).toBe(-1);
			expect(mock).toHaveBeenCalledTimes(2);
		} finally {
			vi.unstubAllGlobals();
			vi.unstubAllEnvs();
		}
	},
);
