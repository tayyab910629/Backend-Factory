import { test, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discover } from "../../apps/cli/src/discover";
import { sourceAnswer, searchRuns } from "../../packages/core/src/questions";
import { assemble } from "../../packages/core/src";
import { fixture } from "../../packages/contracts/src";
test("questions follow different methods and keep branches and source lines", () => {
	const root = mkdtempSync(join(tmpdir(), "bf-ask-"));
	writeFileSync(
		join(root, "entry.ts"),
		`class Orders {
 @Post() startOrder(){return this.checkout()}
 checkout(){try{if (ok) this.store.save("PRIVATE")}catch{this.undo()}}
 @Get() readInvoice(){this.invoice.load()}
 }
 const reviewCart = () => validateCart()
 app.get("/reports",()=> report.list())
 app.post("/refunds",()=> refund.send())`,
	);
	const project = discover(root);
	const order = sourceAnswer(project, "How do orders work?")!;
	expect(order.nodes.map((n) => n.line)).toEqual([2, 2, 3, 3]);
	expect(order.nodes[2].name).toContain("Conditional");
	expect(order.nodes[3].name).toContain("Error handler");
	expect(sourceAnswer(project, "read invoice")!.nodes.at(-1)?.method).toBe(
		"this.invoice.load",
	);
	expect(sourceAnswer(project, "review cart")!.nodes.at(-1)?.method).toBe(
		"validateCart",
	);
	expect(sourceAnswer(project, "reports")!.nodes.at(-1)?.method).toBe(
		"report.list",
	);
	expect(sourceAnswer(project, "refunds")!.nodes.at(-1)?.method).toBe(
		"refund.send",
	);
	expect(sourceAnswer(project, "unrelated")).toBeUndefined();
	expect(JSON.stringify(project)).not.toContain("PRIVATE");
});
test("requests need failure evidence and must match the requested topic", () => {
	const run = assemble(fixture("cold"));
	expect(searchRuns([run], "show failed requests").hit).toBeUndefined();
	run.ops[0].httpStatus = 500;
	expect(searchRuns([run], "show failed requests").hit).toBe(run);
	expect(searchRuns([run], "show bugs").hit).toBe(run);
	expect(searchRuns([run], "why did payroll fail?").hit).toBeUndefined();
});
