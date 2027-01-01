import type { Journey, Project, Station } from "./map";
type Method = NonNullable<Station["methods"]>[number];
type Site = { name: string; line: number };
const call = (m: Method | undefined, re: RegExp) =>
	m?.calls.find((c) => re.test(c.name));
const local = (n: Station, m: Method | undefined, re: RegExp) => {
	const edge = call(m, re);
	return edge && n.methods?.find((f) => "this." + f.name === edge.name);
};
// Recognize a checkout by the actual endpoint, imported service and provider calls.
// A webhook begins a separate request. Never infer it from a session alone.
export function paymentStories(project: Project): Journey[] {
	for (const entry of project.nodes) {
		const start = entry.methods?.find(
			(m) => m.endpoint && /^(start|begin|create)Payment$/i.test(m.name),
		);
		if (!start) continue;
		const handler = local(entry, start, /^this\.\w*Checkout$/) || start;
		const handoff = call(handler, /\.createCheckoutIntent$/);
		if (!handoff) continue;
		const targets = entry.links
			.map((i) => project.nodes[i])
			.filter((n) =>
				n.methods?.some((m) => m.name === handoff.name.split(".").pop()),
			);
		if (targets.length !== 1) continue;
		const service = targets[0],
			checkout = service.methods!.find(
				(m) => m.name === "createCheckoutIntent",
			)!;
		const session = call(checkout, /\.checkout\.sessions\.create$/);
		if (!session || !call(checkout, /claim\w*ContributionAttempt$/)) continue;
		const dashboard = project.nodes.find((n) =>
			[
				"fetchPlayerContributionQuote",
				"setConfirmPayment",
				"startPlayerContributionPayment",
				"hasSquadSpace",
			].every((key) => n.actions?.some((a) => a.name === key)),
		);
		const ui = (name: string) =>
			dashboard?.actions
				?.filter((a) => a.name === name)
				.at(name === "checkoutUrl" ? -1 : 0);
		const paths: Journey[] = [];
		for (const variant of [
			"Hosted checkout",
			"Saved card",
			"Checkout failure",
		]) {
			const nodes: Journey["nodes"] = [];
			function step(
				file: Station,
				site: Site | undefined,
				kind: string,
				name: string,
				detail: string,
			) {
				if (!site) return;
				nodes.push({
					name,
					kind,
					detail,
					file: file.detail.split(" · ")[0],
					line: site.line,
					method: site.name,
					links: [],
					tags: [],
				});
			}
			if (dashboard) {
				step(
					dashboard,
					ui("hasSquadSpace"),
					"select",
					"Join the match",
					"The player selects the open match and taps In. The dashboard checks for room in the squad.",
				);
				step(
					dashboard,
					ui("fetchPlayerContributionQuote"),
					"quote",
					"Review the quote",
					"The dashboard requests a price for this match and shows the contribution and service fee.",
				);
				step(
					dashboard,
					ui("setCommitmentAccepted"),
					"agree",
					"Accept the terms",
					"The player agrees to pay for this fixture before continuing.",
				);
			}
			if (dashboard && variant !== "Saved card")
				step(
					dashboard,
					ui("setPaymentChoice"),
					"method",
					"Choose one-off payment",
					"With no eligible saved card, the player chooses to pay for this match only.",
				);
			step(
				entry,
				start,
				"player",
				"Start payment",
				"The player taps Pay now. The app sends the accepted quote and fixture reference to the payment endpoint.",
			);
			step(
				entry,
				call(handler, /preparePlayer$/),
				"identity",
				"Identify the player",
				"The controller prepares the player and organisation context for this request.",
			);
			step(
				entry,
				call(handler, /loadActionable\w*Response$/),
				"fixture",
				"Check the fixture",
				"Load the player’s response to see whether the request can proceed.",
			);
			step(
				entry,
				call(handler, /resolve\w*Consent$/),
				"consent",
				"Check consent",
				"Resolve the accepted terms before sending the request to the ledger.",
			);
			step(
				entry,
				handoff,
				"ledger",
				"Open checkout",
				"The controller hands the contribution to the payment service. No money has moved yet.",
			);
			step(
				service,
				call(checkout, /resolveCheckoutPayment$/),
				"amount",
				"Resolve the amount",
				"The ledger resolves the payment details for this contribution.",
			);
			step(
				service,
				call(checkout, /getActive\w*SavedPaymentMethod/),
				"choice",
				"Choose a payment route",
				"An eligible saved payment method can take the card path. Otherwise checkout uses a hosted page.",
			);
			step(
				service,
				call(checkout, /claim\w*ContributionAttempt$/),
				"claim",
				"Claim the attempt",
				"An existing attempt may be reused. This walkthrough follows a new attempt.",
			);
			step(
				service,
				call(checkout, /mark\w*ContributionPending$/),
				"pending",
				"Mark payment pending",
				"The response must be available to claim. Pending means the payment still needs confirmation.",
			);
			let success: Method | undefined;
			if (variant === "Saved card") {
				const charge = local(service, checkout, /charge\w*SavedPaymentMethod$/);
				const intent = call(charge, /\.paymentIntents\.create$/);
				const resume = local(service, charge, /resume\w*CardCharge$/);
				success = local(service, resume, /apply\w*ContributionSuccess$/);
				if (!intent || !success) continue;
				step(
					service,
					intent,
					"card",
					"Use the saved card",
					"This branch creates a payment intent for the saved method instead of opening a checkout page.",
				);
				step(
					service,
					call(resume, /apply\w*ContributionSuccess$/),
					"paid",
					"Check the card result",
					"Only a successful intent takes this path to the contribution ledger.",
				);
			} else {
				step(
					service,
					session,
					"hosted",
					"Open hosted checkout",
					"The service requests a checkout session. Creating a session does not confirm payment.",
				);
				if (variant === "Checkout failure") {
					const failure = checkout.calls.find(
						(c, i) =>
							i > checkout.calls.indexOf(session) &&
							c.branch === "Error handler" &&
							/mark\w*ContributionFailed$/.test(c.name),
					);
					if (!failure) continue;
					step(
						service,
						failure,
						"failure",
						"Checkout could not start",
						"If the provider reports a definitive creation failure, the service marks the contribution as failed.",
					);
					step(
						entry,
						call(handler, /release\w*Token$/),
						"release",
						"Release the token if eligible",
						"The controller can release a consumed token when no checkout session was created. This is a possible recovery path.",
					);
				} else {
					const webhook = service.methods!.find((m) =>
						/^processStripeWebhook$/i.test(m.name),
					);
					const verified = local(
						service,
						webhook,
						/processVerified\w*Webhook$/,
					);
					const handle = local(
						service,
						verified,
						/handleCheckoutSessionWebhook$/,
					);
					const apply = local(service, handle, /apply\w*CheckoutSession$/);
					const accepted =
						local(service, apply, /applyAccepted\w*CheckoutSession$/) || apply;
					success = local(service, accepted, /apply\w*ContributionSuccess$/);
					if (!success) continue;
					step(
						service,
						call(checkout, /mark\w*AttemptProviderCreated$/),
						"awaiting",
						"Wait for confirmation",
						"The app stores the session reference. The player still needs to pay before the team can confirm their place.",
					);
					if (dashboard)
						step(
							dashboard,
							ui("checkoutUrl"),
							"pay",
							"Pay at checkout",
							"The browser opens the provider’s checkout. In this example the player authorises the payment.",
						);
					step(
						service,
						webhook,
						"webhook",
						"Stripe calls back",
						"A separate webhook carries the provider event. This walkthrough follows the accepted checkout branch.",
					);
					step(
						service,
						call(handle, /isTerminalProviderEvent$/),
						"replay",
						"Check for a replay",
						"The handler checks whether this event has already been processed before applying it.",
					);
					step(
						service,
						call(accepted, /apply\w*ContributionSuccess$/),
						"paid",
						"Confirm paid status",
						"For a paid session linked to a player contribution, the service applies the successful payment.",
					);
				}
			}
			if (success) {
				for (const f of success.facts ?? []) {
					const site = { name: f.table, line: f.line };
					if (f.tag === "contribution")
						step(
							service,
							site,
							"team",
							"Credit the team",
							"The player’s contribution is credited to the team ledger.",
						);
					if (f.tag === "fee")
						step(
							service,
							site,
							"fee",
							"Separate the service fee",
							"If there is a fee, it is credited separately from the team contribution.",
						);
					if (f.tag === "confirmation")
						step(
							service,
							site,
							"confirmed",
							"Confirm the player",
							"The update moves a pending fixture response to confirmed.",
						);
					if (f.tag === "reconciliation")
						step(
							service,
							site,
							"record",
							"Record the split",
							"A reconciliation record keeps the contribution and fee together for later checks.",
						);
				}
				step(
					service,
					call(success, /dispatch\w*ContributionConfirmed$/),
					"notify",
					"Send confirmation",
					"When the response changes to confirmed, the service starts a notification. Delivery is not guaranteed.",
				);
			}
			paths.push({
				automatic: true,
				inferred: true,
				title: variant,
				terms:
					variant === "Hosted checkout"
						? ["player payments", "player payment", "payment", "checkout"]
						: variant === "Saved card"
							? ["saved card", "saved payment method", "player saved card"]
							: ["checkout failure", "payment failure"],
				nodes,
			});
		}
		if (paths.length) return paths;
	}
	return [];
}
