import { test, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discover } from "../../apps/cli/src/discover";
import { paymentStories } from "../../packages/core/src/payments";
import { outline } from "../../packages/core/src/story";
test("opening scenes depend on the inspected code", () => {
	const root = mkdtempSync(join(tmpdir(), "bf-scenes-"));
	const src = join(root, "app.ts");
	writeFileSync(
		src,
		"class League { @Get() squad(){return this.teams.list()} @Get() myFixtures(){} }",
	);
	const sports = outline(discover(root));
	expect(sports.theme).toBe("Sports");
	expect(sports.nodes[0].method).toBe("squad");
	writeFileSync(
		src,
		"class Storefront { @Get() cart(){return this.products.list()} }",
	);
	expect(outline(discover(root)).theme).toBe("Commerce");
});
test("payment chapters require the imported service and actual calls, even in a large module", () => {
	const root = mkdtempSync(join(tmpdir(), "bf-scenes-"));
	const entry = join(root, "entry.ts");
	const service = join(root, "checkout.ts");
	const controller = `class Team { @Post() startPayment(){return this.beginCheckout()}
 beginCheckout(){return this.service.createCheckoutIntent()} }`;
	writeFileSync(entry, 'import "./checkout";' + controller);
	const implementation = `class Checkout {
 createCheckoutIntent(){this.claimContributionAttempt()
 try{client.checkout.sessions.create()}catch(e){this.markContributionFailed()}}
 processStripeWebhook(){guard(()=>this.processVerifiedStripeWebhook())}
 processVerifiedStripeWebhook(){this.handleCheckoutSessionWebhook()}
 handleCheckoutSessionWebhook(){this.applyCheckoutSession()}
 applyCheckoutSession(){this.applyContributionSuccess()}
 applyContributionSuccess(){this.database.update(responses).set({responseStatus:"confirmed"})}
 }`;
	writeFileSync(service, implementation + " ".repeat(330000));
	const paths = paymentStories(discover(root));
	expect(paths.map((p) => p.title)).toEqual([
		"Hosted checkout",
		"Checkout failure",
	]);
	expect(paths[0].nodes.at(-1)).toMatchObject({
		kind: "confirmed",
		line: 8,
		file: "checkout.ts",
	});
	expect(paths[1].nodes.at(-1)?.kind).toBe("failure");
	writeFileSync(
		join(root, "dashboard.tsx"),
		`function show(){
 if(invite.hasSquadSpace) fetchPlayerContributionQuote();
 setConfirmPayment(quote);
 setCommitmentAccepted(true);
 setPaymentChoice("save-card");
 setPaymentChoice("one-off");
 startPlayerContributionPayment();
 window.location.href=checkout.checkoutUrl;
 }`,
	);
	const [hosted, failure] = paymentStories(discover(root));
	expect(hosted.nodes.slice(0, 5).map((n) => n.kind)).toEqual([
		"select",
		"quote",
		"agree",
		"method",
		"player",
	]);
	expect(hosted.nodes[3].line).toBe(6);
	expect(hosted.nodes.find((n) => n.kind === "pay")).toMatchObject({
		file: "dashboard.tsx",
		line: 8,
	});
	expect(failure.nodes.some((n) => n.kind === "pay")).toBe(false);
	writeFileSync(
		service,
		implementation.replace("this.applyContributionSuccess()", "other()"),
	);
	expect(paymentStories(discover(root)).map((p) => p.title)).toEqual([
		"Checkout failure",
	]);
	writeFileSync(entry, controller);
	expect(paymentStories(discover(root))).toEqual([]);
});
