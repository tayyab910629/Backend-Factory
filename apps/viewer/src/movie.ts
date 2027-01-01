// Render a locally captioned, silent movie without a server-side encoder.
export function movie(
	canvas: HTMLCanvasElement,
	title: string,
	caption: () => string,
	finish: (message: string) => void,
) {
	const mime = [
		"video/mp4;codecs=avc1.42001f",
		"video/webm;codecs=vp9",
		"video/webm",
	].find((type) => MediaRecorder.isTypeSupported(type));
	if (!mime) throw Error("No browser encoder");
	const frame = document.createElement("canvas");
	frame.width = 1440;
	const illustrated = !!canvas.dataset.scene;
	frame.height = illustrated ? 810 : 900;
	const ctx = frame.getContext("2d")!;
	const stream = frame.captureStream(30);
	const data: Blob[] = [];
	const recorder = new MediaRecorder(stream, {
		mimeType: mime,
		videoBitsPerSecond: 7500000,
	});
	let id = 0,
		failed = false;
	const paint = () => {
		if (illustrated) {
			ctx.drawImage(canvas, 0, 0, 1440, 810);
			id = requestAnimationFrame(paint);
			return;
		}
		ctx.fillStyle = "#eff1f2";
		ctx.fillRect(0, 0, 1440, 900);
		const k = Math.min(1440 / canvas.width, 816 / canvas.height);
		ctx.drawImage(
			canvas,
			(1440 - canvas.width * k) / 2,
			(816 - canvas.height * k) / 2,
			canvas.width * k,
			canvas.height * k,
		);
		ctx.fillStyle = "#142e42";
		ctx.fillRect(0, 816, 1440, 84);
		ctx.fillStyle = "#79eacd";
		ctx.font = "bold 21px monospace";
		ctx.fillText("BACKENDFACTORY  /  " + title, 32, 866, 625);
		ctx.textAlign = "right";
		ctx.fillStyle = "#fff";
		ctx.font = "bold 23px Arial";
		ctx.fillText(caption(), 1406, 867, 707);
		ctx.textAlign = "left";
		id = requestAnimationFrame(paint);
	};
	recorder.ondataavailable = (e) => {
		if (e.data.size) data.push(e.data);
	};
	recorder.onerror = () => {
		failed = true;
	};
	recorder.onstop = () => {
		cancelAnimationFrame(id);
		for (const track of stream.getTracks()) track.stop();
		if (failed || !data.length) {
			finish("Encoding failed. Try Chrome.");
			return;
		}
		const a = document.createElement("a");
		a.href = URL.createObjectURL(new Blob(data, { type: mime }));
		a.download =
			"factory-" + Date.now() + (mime.includes("mp4") ? ".mp4" : ".webm");
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 60000);
		finish("Video saved · " + (mime.includes("mp4") ? "MP4" : "WebM"));
	};
	try {
		recorder.start();
	} catch (e) {
		for (const track of stream.getTracks()) track.stop();
		throw e;
	}
	paint();
	return () => {
		if (recorder.state !== "inactive") recorder.stop();
	};
}
