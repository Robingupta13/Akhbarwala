import * as T from 'three';
/** Mobile-oriented three-stage render pass with linear HDR, depth SSAO,
 * quarter-resolution separable bloom, and final color grade. No temporal history.
 */
const VS='varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const brightFS=`
uniform sampler2D inputTex;uniform vec2 texel;varying vec2 vUv;
void main(){vec3 c=(texture2D(inputTex,vUv+texel*vec2(-.5,-.5)).rgb+texture2D(inputTex,vUv+texel*vec2(.5,-.5)).rgb+texture2D(inputTex,vUv+texel*vec2(-.5,.5)).rgb+texture2D(inputTex,vUv+texel*vec2(.5,.5)).rgb)*.25;
float l=max(c.r,max(c.g,c.b));float m=smoothstep(1.05,1.65,l);gl_FragColor=vec4(c*m,1.);}
`;
const blurFS=`
uniform sampler2D inputTex;uniform vec2 stepUv;varying vec2 vUv;
void main(){vec3 c=texture2D(inputTex,vUv).rgb*.227027;
c+=(texture2D(inputTex,vUv+stepUv*1.384615).rgb+texture2D(inputTex,vUv-stepUv*1.384615).rgb)*.316216;
c+=(texture2D(inputTex,vUv+stepUv*3.230769).rgb+texture2D(inputTex,vUv-stepUv*3.230769).rgb)*.070270;gl_FragColor=vec4(c,1.);}
`;
const gradeFS=`
uniform sampler2D sceneColor,sceneDepth,bloomTex;
uniform vec2 texel;uniform mat4 invProjection;
uniform float aoPower,bloomPower,gradePower;
varying vec2 vUv;
vec3 viewPoint(vec2 uv,float z){vec4 q=invProjection*vec4(uv*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
float aoTap(vec2 uv,vec3 p,vec3 n,vec2 d){
 vec2 xy=clamp(uv+d*texel,vec2(.001),vec2(.999));float depth=texture2D(sceneDepth,xy).x;
 if(depth>.9999)return 0.;
 vec3 q=viewPoint(xy,depth),v=q-p;float l=length(v);
 float range=1.-smoothstep(.15,1.45,l);
 return max(0.,dot(n,v/max(l,.0001))-.09)*range;
}
void main(){
 vec3 c=texture2D(sceneColor,vUv).rgb;float z=texture2D(sceneDepth,vUv).x;
 if(aoPower>.001&&z<.9999){
  vec3 p=viewPoint(vUv,z),dx=dFdx(p),dy=dFdy(p),n=normalize(cross(dx,dy));
  if(length(dx)<1. && length(dy)<1. && -p.z<54.){
   float radius=clamp(82./max(3.,-p.z),3.,13.);
   float a=aoTap(vUv,p,n,vec2(radius,0.))+aoTap(vUv,p,n,vec2(-radius,0.))+aoTap(vUv,p,n,vec2(0.,radius))+aoTap(vUv,p,n,vec2(0.,-radius));
   a+=aoTap(vUv,p,n,vec2(radius*.55,radius*.86))+aoTap(vUv,p,n,vec2(-radius*.86,radius*.55))+aoTap(vUv,p,n,vec2(radius*.86,-radius*.55))+aoTap(vUv,p,n,vec2(-radius*.55,-radius*.86));
   c*=1.-min(.32,a*.23*aoPower);
  }
 }
 if(bloomPower>.001)c+=texture2D(bloomTex,vUv).rgb*bloomPower;
 float l=dot(c,vec3(.2126,.7152,.0722));float h=smoothstep(.28,1.28,l);
 c=mix(c,c*mix(vec3(.96,1.025,1.075),vec3(1.06,1.025,.955),h)+vec3(.008,.008,.010),gradePower);
 float saturation=1.+.08*gradePower;c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,saturation);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
function target(w,h,depth=false){const t=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:depth,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});if(depth){t.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);t.depthTexture.minFilter=T.NearestFilter;t.depthTexture.magFilter=T.NearestFilter;}return t;}
export class ArtRenderPipeline{
 constructor(renderer){
  this.renderer=renderer;this.enabled=Boolean(renderer.isWebGLRenderer&&renderer.capabilities?.isWebGL2!==false&&renderer.extensions?.has('EXT_color_buffer_float'));
  this.quality='auto';this.stats={ao:false,bloom:false,hdr:this.enabled};
  if(!this.enabled)return;
  this.world=target(1,1,true);this.a=target(1,1);this.b=target(1,1);
  const material=(fragmentShader,uniforms,toneMapped=false)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader,uniforms,depthWrite:false,depthTest:false,toneMapped});
  this.bright=material(brightFS,{inputTex:{value:this.world.texture},texel:{value:new T.Vector2(1,1)}});
  this.blur=material(blurFS,{inputTex:{value:this.a.texture},stepUv:{value:new T.Vector2()}});
  this.grade=material(gradeFS,{sceneColor:{value:this.world.texture},sceneDepth:{value:this.world.depthTexture},bloomTex:{value:this.a.texture},texel:{value:new T.Vector2(1,1)},invProjection:{value:new T.Matrix4()},aoPower:{value:.8},bloomPower:{value:.18},gradePower:{value:.9}},true);
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.grade);this.quad.frustumCulled=false;
  this.scene=new T.Scene();this.scene.add(this.quad);this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 }
 resize(w,h,ratio){if(!this.enabled)return;const x=Math.max(1,Math.floor(w*ratio)),y=Math.max(1,Math.floor(h*ratio)),bx=Math.max(1,Math.floor(x*.25)),by=Math.max(1,Math.floor(y*.25));this.world.setSize(x,y);if(this.world.depthTexture.image.width!==x||this.world.depthTexture.image.height!==y){this.world.depthTexture.image.width=x;this.world.depthTexture.image.height=y;this.world.depthTexture.needsUpdate=true;}this.a.setSize(bx,by);this.b.setSize(bx,by);this.bright.uniforms.texel.value.set(1/x,1/y);this.grade.uniforms.texel.value.set(1/x,1/y);this.bloomWidth=bx;this.bloomHeight=by;}
 configure(quality){this.quality=quality;this.stats.ao=this.enabled&&quality!=='low';this.stats.bloom=this.enabled&&quality!=='low';if(this.enabled){this.grade.uniforms.aoPower.value=quality==='high'?1.:quality==='low'?0:.75;this.grade.uniforms.bloomPower.value=quality==='high'?.23:quality==='low'?0:.15;}}
 render(scene,camera){
  const r=this.renderer;if(!this.enabled){r.render(scene,camera);return;}
  const original=r.getRenderTarget();r.setRenderTarget(this.world);r.clear();r.render(scene,camera);
  const calls=r.info.render.calls,triangles=r.info.render.triangles;
  if(this.stats.bloom){
   this.quad.material=this.bright;r.setRenderTarget(this.a);r.clear();r.render(this.scene,this.camera);
   this.quad.material=this.blur;this.blur.uniforms.inputTex.value=this.a.texture;this.blur.uniforms.stepUv.value.set(1/this.bloomWidth,0);r.setRenderTarget(this.b);r.render(this.scene,this.camera);
   this.blur.uniforms.inputTex.value=this.b.texture;this.blur.uniforms.stepUv.value.set(0,1/this.bloomHeight);r.setRenderTarget(this.a);r.render(this.scene,this.camera);
  }
  this.quad.material=this.grade;this.grade.uniforms.invProjection.value.copy(camera.projectionMatrixInverse);r.setRenderTarget(original);r.render(this.scene,this.camera);
  this.stats.drawCalls=calls+(this.stats.bloom?4:1);this.stats.triangles=triangles;
 }
 dispose(){if(!this.enabled)return;for(const t of [this.world,this.a,this.b])t.dispose();for(const m of [this.bright,this.blur,this.grade])m.dispose();this.quad.geometry.dispose();}
}
/** Original procedural reflected sky and warm studio sun. Generated once, then
 * PMREM prefiltered for roughness-aware PBR; no network assets.
 */
export function studioEnvironment(renderer){
 if(!renderer.isWebGLRenderer)return null;
 try{
  const scene=new T.Scene();scene.background=new T.Color(0x98d3ef);
  const dome=new T.Mesh(new T.SphereGeometry(20,18,12),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.88,.65,.42),vec3(.21,.57,.85),smoothstep(-.09,.65,d.y));float sun=pow(max(0.,dot(d,normalize(vec3(-.5,.8,.35)))),42.);gl_FragColor=vec4(c+sun*vec3(2.8,2.3,1.6),1.);}' }));scene.add(dome);
  const pmrem=new T.PMREMGenerator(renderer);const out=pmrem.fromScene(scene,.04,.1,100);pmrem.dispose();dome.geometry.dispose();dome.material.dispose();return out;
 }catch(err){console.warn('Prefiltered art environment unavailable',err);return null;}
}
