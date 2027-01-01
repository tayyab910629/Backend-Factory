// A terminal result is shown only when the plan identifies both outcome sources.
export function outcomePage({
	c,
	rect,
	text,
	action,
	t,
	phase,
	outcome,
	result,
}) {
	if (result && t >= 0.78) {
		const progress = phase(t, 0.78, 0.99);
		return outcomePage({
			c,
			rect,
			text,
			action,
			t: 0.1 + 0.9 * progress,
			phase,
			outcome: {
				kind: result.kind,
				title: result.title,
				context:
					result.kind === "confirmed"
						? "Retry confirmed"
						: "Retry unsuccessful",
				afterRetry: true,
			},
		});
	}
	const retry = outcome.kind === "retry",
		ok = outcome.kind === "confirmed",
		pending = retry && t >= 0.57;
	const accent = pending ? "#3655b6" : ok ? "#08765e" : "#b63341";
	const tint = pending ? "#e2e9ff" : ok ? "#d8f5eb" : "#ffe5df";
	const ink = "#14273b",
		muted = "#475d71";
	const appear = retry ? 1 : phase(t, 0.08, 0.32);
	rect(0, 96, 680, 1220, 0, "#f3f7fc");
	text(
		outcome.afterRetry
			? "Retry result"
			: pending
				? "Request sent"
				: retry
					? "Try again"
					: ok
						? "Confirmation"
						: "Update",
		176,
		44,
		muted,
	);
	c.save();
	c.translate(0, 55 * (1 - appear));
	rect(38, 260, 604, retry ? 597 : 794, 46, "#d9e3ec");
	rect(38, 252, 604, retry ? 597 : 794, 46, "#fff");
	const cy = retry ? 429 : 489;
	c.save();
	c.translate(340, cy);
	const scale = 0.65 + 0.43 * appear - 0.08 * phase(t, 0.32, 0.46);
	c.scale(scale, scale);
	rect(-136, -136, 272, 272, 136, tint);
	rect(-103, -103, 206, 206, 103, accent);
	c.strokeStyle = "white";
	c.lineWidth = 19;
	c.lineCap = "round";
	c.lineJoin = "round";
	c.beginPath();
	if (pending || appear < 0.45) c.arc(0, 0, 52, t * 24, t * 24 + 4.65);
	else if (ok) {
		const up = phase(t, 0.25, 0.38);
		c.moveTo(-53, 0);
		c.lineTo(-14, 39);
		c.lineTo(-14 + 72 * up, 39 - 82 * up);
	} else {
		c.moveTo(-38, -38);
		c.lineTo(38, 38);
		c.moveTo(38, -38);
		c.lineTo(-38, 38);
	}
	c.stroke();
	c.restore();
	c.globalAlpha = appear;
	const checking = result && t > 0.65;
	const message = pending
		? checking
			? result.processing
			: "Retrying…"
		: outcome.title;
	const lines = message.length > 16 ? message.split(" ") : [];
	let split = 0;
	for (let i = 1; i < lines.length; i++)
		if (
			Math.abs(lines.slice(0, i).join(" ").length - message.length / 2) <
			Math.abs(lines.slice(0, split).join(" ").length - message.length / 2)
		)
			split = i;
	const y = cy + (retry ? 204 : 230);
	if (split) {
		text(lines.slice(0, split).join(" "), y - 34, 60, ink, 340, 544);
		text(lines.slice(split).join(" "), y + 34, 60, ink, 340, 544);
	} else text(message, y, 63, ink, 340, 544);
	const sub = pending ? "Awaiting confirmation" : outcome.context;
	if (sub && sub.toLowerCase() !== message.toLowerCase())
		text(sub, y + (retry ? 126 : 164), 43, muted, 340, 535);
	c.restore();
	if (retry) {
		const { x, y, w, h } = action;
		rect(x, y + 8, w, h, 38, "#b8c5da");
		rect(x, y, w, h, 38, t > 0.45 && t < 0.56 ? "#0b387c" : "#183863");
		rect(x + 44, y + 42, 64, 64, 32, "#ffffff36");
		text(
			pending ? (result ? "Processing…" : "Sending…") : outcome.action,
			y + h / 2,
			58,
			"white",
			384,
			404,
		);
	}
	if (result && pending) {
		const v = phase(t, 0.57, 0.78);
		rect(94, 1152, 492, 9, 4, "#dce5f5");
		rect(94, 1152, 492 * v + 1, 9, 4, "#3655b6");
	}
	text("Illustrated status", 1214, 36, muted);
	rect(226, 1358, 228, 12, 6, ink);
}
