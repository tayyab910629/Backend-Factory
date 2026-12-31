import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { start } from "../../dist/apps/cli/src/server";
import { discover } from "../../dist/apps/cli/src/discover";
test("source tour, route search, real Node trace and video", async ({
	page,
}, info) => {
	const dir = info.outputPath("billing");
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(
		path.join(dir, "server.cjs"),
		`const app=require("express")()
 const invoice=require("./invoice")
 const http=require("node:http")
 const pricing=http.createServer((req,res)=>res.end("13"))
 pricing.listen(0,"127.0.0.1")
 app.get("/payments",(_,res)=>http.get("http://127.0.0.1:"+pricing.address().port+"/price",resp=>{
 let value="";resp.on("data",b=>value+=b);resp.on("end",()=>res.json(invoice(Number(value))))
 }))
 const s=app.listen(0,"127.0.0.1",()=>console.log("Test http://127.0.0.1:"+s.address().port))
 process.stdin.once("data",()=>{process.stdin.pause();s.close();pricing.close()})`,
	);
	fs.writeFileSync(
		path.join(dir, "invoice.js"),
		'const total=require("./total");module.exports=n=>({total:total(n)})',
	);
	fs.writeFileSync(path.join(dir, "total.js"), "module.exports=n=>n*2");
	const proc = spawn(
		process.execPath,
		[
			path.resolve("dist/apps/cli/src/index.js"),
			"--no-open",
			"--start",
			"server.cjs",
		],
		{ cwd: dir, stdio: ["pipe", "pipe", "inherit"] },
	);
	let log = "";
	proc.stdout.on("data", (d) => (log += d));
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	try {
		await expect.poll(() => log, { timeout: 15000 }).toContain("Test http");
		const [viewer, , target] = log.match(/http:\/\/127\.0\.0\.1:\d+/g)!;
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(viewer);
		await expect(page.getByText("Source tour · inferred")).toBeVisible();
		await page
			.getByLabel("Ask about your project")
			.fill("How does my payment system work?");
		await page.getByText("Find journey").click();
		await expect(page.getByRole("status")).toContainText("Source match");
		await page.waitForTimeout(1450);
		await page.screenshot({ path: "evidence/source-project.png" });
		await page.getByText("Live", { exact: true }).click();
		expect(
			await (await fetch(target + "/payments?secret=HIDDEN")).json(),
		).toEqual({ total: 26 });
		await expect(page.locator("footer")).toContainText(
			"Recorded · GET /payments · settled",
		);
		await page.getByText("Find journey").click();
		await expect(page.getByRole("status")).toContainText(
			"Matched a recorded request",
		);
		await expect(page.locator(".ops button")).toHaveCount(3);
		await page.waitForTimeout(1150);
		await page.screenshot({ path: "evidence/trace-project.png" });
		await page.getByLabel("Animation speed").selectOption("2");
		const pending = page.waitForEvent("download", { timeout: 16000 });
		await page.getByText("Export video").click();
		const download = await pending;
		const file =
			"evidence/recorded-project." +
			download.suggestedFilename().split(".").pop();
		await download.saveAs(file);
		expect(fs.statSync(file).size).toBeGreaterThan(10000);
		expect(await page.content()).not.toContain("HIDDEN");
		expect(errors).toEqual([]);
	} finally {
		const end = once(proc, "exit");
		proc.stdin.end("done");
		if (proc.exitCode === null) await end;
	}
});
test("maps this workspace without running its source", async ({ page }) => {
	const s = await start("serve", 0, 0, undefined, discover());
	try {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(s.url);
		await expect(page.locator("footer")).toContainText("bounded view");
		await page.waitForTimeout(2550);
		await page.screenshot({ path: "evidence/own-project.png" });
	} finally {
		await page.close();
		await s.close();
	}
});
