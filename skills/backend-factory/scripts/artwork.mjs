// One coordinate space for a source image and its interactive regions.
// Use native buttons and text nodes inside returned panels.
export function artwork(
	host,
	{ src, alt, width, height, fit = "contain", focus = [0.5, 0.5] },
) {
	if (
		!(width > 0 && height > 0) ||
		!/^data:image\/(?:png|jpeg|webp);base64,/.test(src)
	)
		throw Error("Expected an embedded image with pixel dimensions");
	const layer = document.createElement("div"),
		plane = document.createElement("div"),
		image = new Image();
	if (getComputedStyle(host).position === "static")
		host.style.position = "relative";
	Object.assign(layer.style, {
		position: "absolute",
		inset: "0",
		overflow: "hidden",
		isolation: "isolate",
		background: "#101828",
		zIndex: 1,
		cursor: "default",
	});
	Object.assign(plane.style, {
		position: "absolute",
		containerType: "inline-size",
	});
	image.alt = alt;
	image.draggable = false;
	image.src = src;
	Object.assign(image.style, {
		display: "block",
		width: "100%",
		height: "100%",
	});
	plane.append(image);
	layer.append(plane);
	host.append(layer);
	layer.dataset.artwork = "";
	layer.hidden = true;
	const layout = () => {
		const w = host.clientWidth,
			h = host.clientHeight;
		const scale = (fit === "cover" ? Math.max : Math.min)(
			w / width,
			h / height,
		);
		const sw = width * scale,
			sh = height * scale;
		Object.assign(plane.style, {
			width: sw + "px",
			height: sh + "px",
			left: (w - sw) * focus[0] + "px",
			top: (h - sh) * focus[1] + "px",
		});
	};
	const observer = new ResizeObserver(layout);
	observer.observe(host);
	layout();
	const panel = (x, y, w, h) => {
		if (
			![x, y, w, h].every(Number.isFinite) ||
			x < 0 ||
			y < 0 ||
			w <= 0 ||
			h <= 0 ||
			x + w > width ||
			y + h > height
		)
			throw RangeError("Panel outside image");
		const node = document.createElement("div");
		Object.assign(node.style, {
			position: "absolute",
			left: (x / width) * 100 + "%",
			top: (y / height) * 100 + "%",
			width: (w / width) * 100 + "%",
			height: (h / height) * 100 + "%",
		});
		node.dataset.artPanel = "";
		plane.append(node);
		return node;
	};
	return {
		layer,
		image,
		panel,
		show(visible) {
			layer.hidden = !visible;
		},
		dispose() {
			observer.disconnect();
			layer.remove();
		},
	};
}
