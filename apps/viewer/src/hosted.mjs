// An illustrative external checkout, drawn entirely on the device's glass.
// The incoming navigation is automatic. Only submission gets a finger press.
export function hostedPage({
	c,
	t,
	phase,
	rect,
	text,
	action,
	display,
	hosted,
}) {
	const ink = "#14223a",
		soft = "#52627a",
		accent = "#5546da";
	const entering = phase(t, 0.025, 0.22),
		sent = phase(t, 0.54, 0.68);
	const { x, y, w, h } = action;
	const title = hosted.provider || hosted.title;
	c.save();
	c.beginPath();
	c.rect(0, 92, 680, 1240);
	c.clip();
	rect(0, 92, 680, 1240, 0, "#f5f7fd");
	if (entering < 1) {
		text("Opening", 504, 52, soft);
		text(title, 608, 80, ink);
		rect(115, 738, 450, 13, 6, "#d2d8e5");
		rect(115, 738, 450 * phase(t, 0, 0.13), 13, 6, accent);
	}
	c.translate(0, (1 - entering) * 1240);
	rect(0, 92, 680, 1240, 0, "#f6f8fe");
	rect(34, 111, 612, 92, 46, "#e4e9f4");
	c.lineWidth = 8;
	c.strokeStyle = soft;
	c.beginPath();
	c.arc(91, 151, 13, Math.PI, 2 * Math.PI);
	c.stroke();
	rect(72, 151, 38, 27, 6, soft);
	text(title, 158, 46, ink, 351, 422);
	for (const a of [567, 584, 601]) rect(a, 154, 8, 8, 4, soft);
	text(hosted.title, 282, 62, ink, 340, 562);
	rect(39, 360, 602, 524, 40, "#dce3ef");
	rect(42, 363, 596, 516, 38, "#ffffff");
	rect(80, 415, 75, 53, 9, accent);
	rect(80, 427, 75, 10, 0, "#ddd9ff");
	rect(90, 449, 21, 8, 2, "#ffffff");
	text("Card", 443, 47, ink, 237, 143);
	rect(537, 422, 42, 42, 21, accent);
	rect(550, 435, 16, 16, 8, "white");
	const stroke = (a, b, width, height) => {
		rect(a, b, width, height, 20, "#cbd3e4");
		rect(a + 3, b + 3, width - 6, height - 6, 17, "#f9fbff");
	};
	stroke(79, 510, 522, 121);
	const fill = phase(t, 0.21, 0.37);
	if (!fill) text("Card number", 571, 41, soft);
	for (let k = 0; k < 16; k++) {
		if (k >= fill * 16) break;
		rect(108 + 28 * k + Math.floor(k / 4) * 14, 562, 16, 16, 8, ink);
	}
	stroke(79, 648, 254, 117);
	stroke(347, 648, 254, 117);
	text(t < 0.32 ? "Expiry" : "•• / ••", 706, 41, soft, 206, 220);
	text(t < 0.36 ? "CVC" : "•••", 706, 41, soft, 474, 220);
	rect(80, 811, 520, 6, 3, "#e4e8f3");
	rect(80, 811, 520 * fill, 6, 3, accent);
	rect(x, y + 9, w, h, 39, "#b9bad6");
	rect(
		x,
		y,
		w,
		h,
		39,
		t >= 0.47 && t < 0.58 ? "#3027a6" : sent > 0.5 ? ink : accent,
	);
	if (sent > 0.5) {
		c.strokeStyle = "#90ebde";
		c.lineWidth = 10;
		c.lineCap = "round";
		c.beginPath();
		c.arc(x + 76, y + h / 2, 23, t * 32, t * 32 + 4.4);
		c.stroke();
	} else {
		rect(x + 45, y + 43, 62, 62, 31, "#ffffff35");
		if (t > 0.43 && t < 0.57) rect(x + 23, y + 21, 106, 106, 53, "#ffffff45");
	}
	text(
		sent > 0.5 ? "Processing" : display.action,
		y + h / 2,
		62,
		"#fff",
		380,
		410,
	);
	text(
		sent > 0.5 ? "Awaiting confirmation" : "Illustrated checkout",
		1204,
		43,
		soft,
		340,
		568,
	);
	c.restore();
	rect(226, 1358, 228, 12, 6, ink);
}
