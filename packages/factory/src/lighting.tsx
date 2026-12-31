import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as T from "three";

// A local studio panorama. Long strip lights show the curvature of turned metal.
function studio(gl: T.WebGLRenderer) {
	const width = 512,
		height = 256,
		texels = new Float32Array(width * height * 4);
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const u = x / width,
				v = y / height,
				i = 4 * (y * width + x);
			const window =
				v > 0.53 &&
				v < 0.85 &&
				((u > 0.08 && u < 0.23) ||
					(u > 0.64 && u < 0.71) ||
					(u > 0.41 && u < 0.435));
			const strip = (v > 0.38 && v < 0.42) || v > 0.9;
			const grey = window
				? 6.2
				: strip
					? 2.3
					: v > 0.55
						? 0.32
						: v > 0.45
							? 0.055
							: 0.46;
			texels.set(
				[grey * (u > 0.5 ? 0.9 : 1.05), grey, grey * (u > 0.5 ? 1.11 : 0.9), 1],
				i,
			);
		}
	const t = new T.DataTexture(texels, width, height, T.RGBAFormat, T.FloatType);
	t.mapping = T.EquirectangularReflectionMapping;
	t.needsUpdate = true;
	const pm = new T.PMREMGenerator(gl),
		env = pm.fromEquirectangular(t);
	pm.dispose();
	t.dispose();
	return env;
}
// An orthographic depth buffer has linear distances. Opposing samples cancel
// the gradient on a flat surface but leave occlusion at mechanical joints.
const fragmentShader = `
uniform sampler2D colour;
uniform sampler2D depth;
uniform vec2 pixel;
uniform float span;
uniform float zoom;
varying vec2 uv0;
float difference(vec2 offset,float z){
 return (z-texture2D(depth,uv0+offset*pixel).r)*span;
}
float cavity(float a,float b,float radius){
 float h=max(0.,max(a,b)+min(0.,min(a,b)));
 return smoothstep(.005,.75,h/radius)*(1.-smoothstep(.12,.85,h));
}
void main(){
 vec3 rgb=texture2D(colour,uv0).rgb;
 float z=texture2D(depth,uv0).r;
 float ao=0.;
 if(z<.999){
   float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int i=0;i<18;i++){
     float t=(float(i)+.5)/18.;
     float dist=1.+zoom*.42*t*t;
     vec2 dir=dist*vec2(cos(angle),sin(angle));
     ao+=cavity(difference(dir,z),difference(-dir,z),dist/zoom);
     angle+=2.39996;
   }
   // Symmetric second differences keep sloping faces clean and outline reveals.
   float ridge=0., crease=0.;
   for(int j=0;j<4;j++){
     float a=.785398*float(j);
     vec2 v=vec2(cos(a),sin(a))*1.44;
     float d=difference(v,z)+difference(-v,z);
     crease+=smoothstep(.012,.085,d);
     ridge+=smoothstep(.016,.085,-d);
   }
   rgb*=exp(-vec3(1.85,1.69,1.47)*ao/18.);
   rgb=mix(rgb,vec3(.012,.033,.056),.17*crease);
   rgb+=vec3(.062,.066,.07)*ridge*(1.-.23*crease);
 } else {
   vec2 pos=uv0-vec2(.44,.65);
   rgb*=vec3(.97,.98,.99)-dot(pos,pos)*vec3(.24,.2,.15);
 }
 // A soft shoulder retains highlights on enamel panels and the silver bed.
 vec3 highlights=max(rgb-.74,0.);
 rgb=min(rgb,vec3(.74))+.26*(1.-exp(-highlights/.26));
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
}`;
export function Studio() {
	const { gl, scene, camera, size } = useThree();
	const pass = useMemo(() => {
		const target = new T.WebGLRenderTarget(1, 1, {
			samples: 4,
			depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
			type: T.HalfFloatType,
		});
		const quad = new T.Mesh(
			new T.PlaneGeometry(2, 2),
			new T.ShaderMaterial({
				uniforms: {
					colour: { value: target.texture },
					depth: { value: target.depthTexture },
					span: { value: 150 },
					zoom: { value: 1 },
					pixel: { value: new T.Vector2() },
				},
				vertexShader:
					"varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}",
				fragmentShader,
				depthTest: false,
				depthWrite: false,
			}),
		);
		quad.frustumCulled = false;
		return { target, quad, cam: new T.Camera() };
	}, []);
	useLayoutEffect(() => {
		const env = studio(gl);
		scene.environment = env.texture;
		scene.environmentIntensity = 0.455;
		return () => {
			scene.environment = null;
			env.dispose();
			pass.target.dispose();
			pass.quad.material.dispose();
			pass.quad.geometry.dispose();
		};
	}, [gl, pass, scene]);
	useLayoutEffect(() => {
		const { x, y } = gl.getDrawingBufferSize(new T.Vector2());
		pass.target.setSize(x, y);
		pass.quad.material.uniforms.pixel.value.set(1 / x, 1 / y);
	}, [size, gl, pass]);
	useFrame(() => {
		const { target, quad, cam } = pass;
		quad.material.uniforms.span.value = camera.far - camera.near;
		quad.material.uniforms.zoom.value = camera.zoom * gl.getPixelRatio();
		gl.setRenderTarget(target);
		gl.render(scene, camera);
		gl.setRenderTarget(null);
		gl.render(quad, cam);
	}, 1);
	return null;
}
