import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

test("the skill discovers local styles, verifies references and bundles an independent offline experience", async ({}, info) => {
	const repo = info.outputPath("sample checkout"),
		draft = info.outputPath("fresh guide");
	for (const folder of [repo, draft]) fs.mkdirSync(folder, { recursive: true });
	const run = (name: string, ...args: string[]) =>
		spawnSync(
			process.execPath,
			["skills/backend-factory/scripts/" + name + ".mjs", ...args],
			{
				encoding: "utf8",
				timeout: 45000,
				env: {
					...process.env,
					...(process.platform === "win32" ? { BF_CHANNEL: "chrome" } : {}),
				},
			},
		);
	const write = (name: string, content: string) =>
		fs.writeFileSync(path.join(draft, name), content);
	fs.writeFileSync(
		path.join(repo, "theme.css"),
		":root { --accent: #425fed; --space: 2px; }",
	);
	fs.writeFileSync(
		path.join(repo, "tailwind.config.js"),
		'throw Error("Do not execute");',
	);
	fs.mkdirSync(path.join(repo, "node_modules"));
	fs.writeFileSync(
		path.join(repo, "node_modules/theme.css"),
		"--accent: #123456;",
	);
	const scan = JSON.parse(run("theme", repo).stdout);
	expect(scan.candidates.map((c: { file: string }) => c.file)).toEqual([
		"theme.css",
	]);
	expect(scan.candidates[0].tokens).toContainEqual([1, "--accent", "#425fed"]);
	const source = {
		file: "theme.css",
		line: 1,
		anchor: scan.candidates[0].tokens[0][2],
	};
	write("sources.json", JSON.stringify([{ ...source, line: 2 }]));
	expect(run("experience", draft, repo).stderr).toContain("Stale source");
	write("sources.json", JSON.stringify([source]));
	write("page.html", "<button>Change</button><script>/*bundle*/</script>");
	write(
		"app.js",
		`import { WebGLRenderer, Vector3, Scene, OrthographicCamera, MeshStandardMaterial } from "three";
 import {gearPair,fitHubs,studio} from "backend-factory/mechanics";
 import {joint} from "backend-factory/spatial";
 if(joint(new Vector3(),new Vector3(1,0,0),new Vector3(0,1,0),1,1).miss>1e-6)throw Error("contact");
 import refs from "./sources.json";
 const r=new WebGLRenderer(); r.setSize(220,160); document.body.append(r.domElement);
 const scene=new Scene(),camera=new OrthographicCamera(-.7,1.5,.8,-.8,.1,10);
 camera.position.z=3;
 studio(r,scene,new Vector3(.4,0,0),1.5);
 const material=new MeshStandardMaterial({color:refs[0].anchor,metalness:.7,roughness:.3});
 const drive=gearPair({teeth:[24,16],pitch:.04,depth:.08,material});
 fitHubs(drive,.08,material,new MeshStandardMaterial({color:0xffbd45}));
 scene.add(drive.group);
 const paint=a=>{drive.turn(a); r.render(scene,camera)};paint(0);
 document.querySelector("button").onclick=()=>{paint(.38);document.title="Changed"};`,
	);
	write(
		"check.mjs",
		`export default async function(p,capture){await capture("subject-contact");await p.locator('button').click();if(await p.title()!=="Changed")throw Error("Control failed");await capture("backend-changed")}`,
	);
	const result = run("experience", draft, repo);
	expect(result.status, result.stderr).toBe(0);
	fs.copyFileSync(
		path.join(draft, "desktop.png"),
		path.join(draft, "scene.png"),
	);
	for (const device of ["desktop", "phone"]) {
		const shot = (x: string) =>
			fs.readFileSync(path.join(draft, device + x + ".png"));
		expect(shot("").equals(shot("-backend-changed"))).toBe(false);
	}
	write(
		"check.mjs",
		`export default async function(p,capture){await capture("subject-contact");await capture("backend-write")}`,
	);
	expect(run("experience", draft, repo).stderr).toContain(
		"identical 3D viewport",
	);
	write(
		"page.html",
		'<meta name="viewport" content="width=device-width"><div id="stage" style="width:300px;height:200px"></div><script>/*bundle*/</script>',
	);
	write(
		"app.js",
		`import {artwork} from "backend-factory/artwork";
 import scene from "./scene.png";
 const art=artwork(document.getElementById("stage"),{src:scene,alt:"test",width:1440,height:960});
 const b=document.createElement("button");b.textContent="Inspect";b.onclick=()=>b.textContent="Done";
 art.panel(360,360,720,240).append(b);art.show(true);`,
	);
	write(
		"check.mjs",
		`export default async function(page,capture){
 await page.click("button");if(await page.innerText("button")!=="Done")throw Error("Overlay");
 await capture("art-detail")}`,
	);
	const photo = run("experience", draft, repo);
	expect(photo.status, photo.stderr).toBe(0);
});
