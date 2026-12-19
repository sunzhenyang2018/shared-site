import * as T from './vendor/three.module.min.js'

// Sample the depth of the room in metres. Unlike a painted shadow these creases
// follow the viewing angle and the edge of a key as it moves.
export function lightPass(renderer) {
  const target=new T.WebGLRenderTarget(1,1,{
    samples:Math.min(4,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1),
    colorSpace:T.SRGBColorSpace
  })
  const screen=new T.Scene()
  const eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const material=new T.ShaderMaterial({
    uniforms:{
      uColor:{value:target.texture},uDepth:{value:target.depthTexture},
      uClip:{value:new T.Vector2()},uLens:{value:new T.Vector2()}
    },
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D uColor,uDepth;
      uniform vec2 uClip,uLens;
      varying vec2 coord;
      vec3 atPoint(vec2 uv){
        float z=texture2D(uDepth,uv).r;
        float d=uClip.x*uClip.y/mix(uClip.y,uClip.x,z);
        return vec3((2.*uv-1.)*uLens,-1.)*d;
      }
      void main(){
        vec3 color=texture2D(uColor,coord).rgb;
        vec3 pos=atPoint(coord);
        vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float darkness=0.;
        if(pos.z > -2.5) {
          vec2 span=.036/(-pos.z*uLens);
          float a=grain*6.283;
          vec2 v=vec2(cos(a),sin(a));
          for(int i=0;i<16;i++){
            float r=(float(i)+1.)*.0625;
            vec3 delta=atPoint(coord+v*span*r*r)-pos;
            float len=length(delta);
            float side=dot(normal,delta)/(len+.0005);
            darkness+=max(0.,side-.09)*(1.-smoothstep(.018,.108,len));
            v=mat2(-.73737,.67549,-.67549,-.73737)*v;
          }
        }
        color*=max(.26,1.-darkness*.205);
        color=pow(color,vec3(1.067,1.07,1.054))*1.07;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(grain-.5)*.018;
      }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  return function render(scene,camera) {
    const {width,height}=renderer.domElement
    target.setSize(width,height)
    material.uniforms.uClip.value.set(camera.near,camera.far)
    const fov=Math.tan(camera.fov*Math.PI/360)
    material.uniforms.uLens.value.set(fov*camera.aspect,fov)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(screen,eye)
  }
}
