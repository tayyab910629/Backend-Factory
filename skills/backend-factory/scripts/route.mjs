// Reconcile the storyboard with the call sites that surround its chosen branch.
// An inline call is cited to its caller. A method record is not a runtime span.
export function reconcile(route, rows) {
	const path = route.stages.map((s) => ({ ...s }));
	const record = (s) =>
		rows.find(
			(r) => r.method === s.method && r.file + ":" + r.line === s.source,
		);
	const words = (name) =>
		name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
	const extra = (parent, kind, title, detail) => ({
		...parent,
		kind,
		title,
		detail,
	});
	const hosted = path.findIndex((s) => s.kind === "hosted");
	// A UI read describing a later observation cannot be an intermediate
	// operation between receiving a redirect and following it.
	if (hosted > 0) {
		const later = path
			.slice(0, hosted)
			.filter(
				(s) =>
					s.kind === "read" &&
					record(s)?.uiSignals?.length &&
					/after|later|refresh/i.test(s.detail),
			);
		for (const s of later) {
			path.splice(path.indexOf(s), 1);
			path.splice(path.length - 1, 0, s);
		}
	}
	const last = path.at(-1);
	if (last.kind === "return" && record(last)?.uiSignals?.length) {
		last.title = "Back on the phone";
		last.detail =
			route.outcome === "failed"
				? "The failure is visible once the app reads the failed state. A fresh read may be needed."
				: "The phone can show success once the app receives or reloads the confirmed state.";
	}
	const result = [];
	for (const [i, stage] of path.entries()) {
		const row = record(stage);
		const calls = row?.calls ?? [];
		const next = path[i + 1];
		if (
			stage.kind === "write" &&
			next?.kind === "read" &&
			calls.includes(next.method)
		) {
			result.push(next);
			path.splice(i + 1, 1);
		}
		const remote = calls.filter((c) =>
			/^[\w$]+(?:\.\w+)+\.(create|confirm|retrieve)$/.test(c),
		);
		if (stage.kind === "request" && remote.length) {
			stage.kind = "provider";
			if (
				remote.some((c) => c.endsWith(".confirm")) &&
				row.conditional?.some((c) => remote.includes(c))
			) {
				stage.detail =
					"If the current state requires confirmation, the service calls " +
					remote.find((c) => c.endsWith(".confirm")) +
					" and checks the returned status.";
			}
		}
		result.push(stage);
		if (stage.kind === "endpoint") {
			const child = path
				.slice(i + 1)
				.find(
					(s) =>
						s.kind !== "read" &&
						calls.some((c) => c.split(".").at(-1) === s.method),
				);
			if (!child) continue;
			const branch = calls.findIndex(
				(c) => c.split(".").at(-1) === child.method,
			);
			if (next?.kind === "read" && calls.includes(next.method)) {
				result.push(next);
				path.splice(i + 1, 1);
			}
			const checks = calls
				.slice(0, branch)
				.filter((c) =>
					/^(getActive|resolve\w+Active|loadActionable|resolveAccepted)|\.assert\w+Required|\.consumeToken$/.test(
						c,
					),
				);
			for (const c of checks) {
				const label = words(c.split(".").at(-1));
				result.push(
					extra(
						stage,
						"check",
						label[0].toUpperCase() + label.slice(1),
						"Before " +
							child.method +
							", the service can call " +
							c +
							" here. Conditional checks depend on the request.",
					),
				);
			}
		}
		if (/^claim[A-Z]/.test(stage.method)) {
			const parent = path
				.slice(0, i)
				.reverse()
				.find((s) => record(s)?.calls?.includes(stage.method));
			const replay = record(parent ?? {})?.calls?.find((c) =>
				/^replay[A-Z]/.test(c),
			);
			if (replay && !path.some((s) => s.method === replay))
				result.push(
					extra(
						parent,
						"check",
						"Check for replay",
						"An existing attempt can go through " +
							replay +
							". This example follows a new attempt.",
					),
				);
		}
		if (stage.kind === "provider") {
			for (const c of remote.filter((c) => c.endsWith(".create"))) {
				const prior = remote.find((v) => v.endsWith(".retrieve"));
				result.push(
					extra(
						stage,
						"request",
						"Create " + words(c.split(".").at(-2)),
						(prior ? "An existing reference can use " + prior + ". " : "") +
							"A new request uses " +
							c +
							".",
					),
				);
				for (const name of calls
					.slice(calls.indexOf(c) + 1)
					.filter((n) => /^(stamp|mark).*Provider/.test(n))) {
					const target = rows.find(
						(r) => r.method === name && r.file === row.file,
					);
					if (target && !path.some((s) => s.method === name))
						result.push({
							kind: "write",
							title: words(name),
							detail:
								"The service calls " + name + " to track the remote operation.",
							method: name,
							source: target.file + ":" + target.line,
						});
				}
			}
		}
		if (hosted >= 0 && stage.kind === "write" && i < hosted) {
			const parent = path
				.slice(0, i)
				.reverse()
				.find((s) => record(s)?.calls?.includes(stage.method));
			const seq = record(parent ?? {})?.calls ?? [];
			const stop = seq.findIndex(
				(c) => c.endsWith(".create") && c.split(".").length >= 3,
			);
			if (
				!/^record/.test(stage.method) &&
				stop > seq.indexOf(stage.method) &&
				stop >= 0 &&
				!path
					.slice(i + 1, hosted)
					.some(
						(s) =>
							seq.includes(s.method) &&
							!/^record/.test(s.method) &&
							seq.indexOf(s.method) < stop &&
							seq.indexOf(s.method) > seq.indexOf(stage.method),
					)
			) {
				const call = seq[stop];
				if (!result.some((s) => s.detail.includes(call)))
					result.push(
						extra(
							parent,
							"provider",
							"Create " + words(call.split(".").at(-2)),
							"The server calls " +
								call +
								" before it can return a redirect URL.",
						),
					);
			}
		}
	}
	return { ...route, stages: result };
}
