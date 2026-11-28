// Surface foam is transported on the GPU. The solver tracks mixed milk in the bulk.
class GPUCup {
  constructor(size) {
    this.canvas=document.createElement('canvas');
    this.canvas.width=this.canvas.height=size;
    const gl=this.gl=this.canvas.getContext('webgl2',{antialias:false,alpha:false});
    if(!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('Float targets unavailable');
    this.size=size;
    const vertex=`#version 300 es
    out vec2 uv;
    void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(2.*p-1.,0,1);}`;
    const program=(fragment)=>{
      const p=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 uv;out vec4 color;uniform sampler2D state;\n'+fragment]]){
        const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p,s);gl.deleteShader(s);
      }
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      return p;
    };
    this.update=program(`
      uniform vec2 start,end;
      uniform float rate,height,finish,surfaceShare;
      uniform sampler2D field;
      void main(){
        vec2 seg=end-start;
        float t=clamp(dot(uv-start,seg)/max(dot(seg,seg),1e-10),0.,1.);
        float d=length(uv-start-t*seg);
        vec2 drift=(texture(field,vec2(uv.x,1.-uv.y)).rg*255.-128.)/32./60.;
        drift.y=-drift.y;
        float thickness=texture(state,uv).z;
        float broad=1.-height;
        float shearWidth=.006+.019*broad;
        float shearStrength=height*height*(.76+.12*broad);
        vec2 trace=uv-drift*(1.-.18*thickness)-shearStrength*seg*exp(-d/shearWidth);
        float c=texture(state,trace).z;
        vec2 sz=vec2(textureSize(state,0)),px=1./sz;
        vec2 f=fract(trace*sz-.5), near=(floor(trace*sz)+.5)*px;
        float mid=texture(state,near).z;
        vec2 lap=vec2(texture(state,near+vec2(px.x,0)).z+texture(state,near-vec2(px.x,0)).z,
                      texture(state,near+vec2(0,px.y)).z+texture(state,near-vec2(0,px.y)).z)-2.*mid;
        vec2 origin=(floor(trace*sz-.5)+.5)*px;
        vec4 neighbors=vec4(texture(state,origin).z,texture(state,origin+vec2(px.x,0)).z,
                            texture(state,origin+vec2(0,px.y)).z,texture(state,origin+px).z);
        c=clamp(c-.45*dot(f*(1.-f),lap),min(min(neighbors.x,neighbors.y),min(neighbors.z,neighbors.w)),
                 max(max(neighbors.x,neighbors.y),max(neighbors.z,neighbors.w)));
        float radius=(.003+(.015+.037*broad*broad)*sqrt(rate))*broad*broad+(.00135+.0009*rate)*height;
        float thick=max(0.,1.-dot(uv-end,uv-end)/(radius*radius))*(.34+.60*rate);
        float fine=clamp((radius*(1.-finish*.94*t)-d)*sz.x+.5,0.,1.)*(.24+.38*rate);
        float suspended=texture(state,trace).g;
        float depth=dot(uv-end,uv-end)/(radius*radius);
        suspended+=(1.-suspended)*rate*(1.-surfaceShare)*(.52-.45*height)*exp(-.35*depth);
        float rise=suspended*.085;
        c=mix(c,1.,step(.00001,rate)*surfaceShare*mix(thick,fine,height));
        // A little mixed coffee travels beneath the visible foam at the impact.
        float tone=texture(state,trace).a;
        float blend=rate*broad*.12*exp(-.18*depth);
        color=vec4(texture(field,vec2(uv.x,1.-uv.y)).b,suspended-rise,mix(c,1.,rise),mix(tone,.87,blend));
      }`);
    this.display=program(`uniform float bulk; void main(){
      float foam=texture(state,uv).z,r=length(uv-.5);
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      vec3 espresso=mix(vec3(.55,.29,.12),vec3(.72,.45,.22),smoothstep(.06,.48,r));
      espresso=mix(espresso,vec3(.84,.65,.49),clamp(bulk+.66*texture(state,uv).r,0.,1.));
      espresso+=vec3(.21,.157,.105)*(texture(state,uv).a-.5);
      color=vec4(mix(espresso,vec3(.995,.967,.89),smoothstep(.008,.82,foam))+(grain-.5)*.013,1);
    }`);
    this.bulkLocation=gl.getUniformLocation(this.display,'bulk');
    this.uniforms=Object.fromEntries(['start','end','field','rate','height','finish','surfaceShare'].map(k=>[k,gl.getUniformLocation(this.update,k)]));
    this.targets=[0,1].map(()=>{
      const tex=gl.createTexture(),fb=gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,size,size);
      for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete fluid target');
      return {tex,fb};
    });
    this.motion=new CupFlow(60,1);
    this.packed=new Uint8ClampedArray(60*60*4);
    this.fieldBytes=new Uint8Array(this.packed.buffer);
    this.field=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.field);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,60,60);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    this.seed=new Float32Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)
      this.seed[4*(y*size+x)+3]=cremaTone((x+.5)/size,1-(y+.5)/size);
    this.index=0;this.clear();
  }
  clear(){
    this.motion.clear();
    const gl=this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    for(const {tex} of this.targets){
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,this.size,this.size,gl.RGBA,gl.FLOAT,this.seed);
    }
  }
  step(jet){
    const gl=this.gl,u=this.uniforms,dt=1/30;
    const x=jet?.x??0,y=1-(jet?.y??0),sx=jet?.fromX??x,sy=1-(jet?.fromY??jet?.y??0);
    gl.useProgram(this.update);
    gl.uniform2f(u.start,sx,sy);gl.uniform2f(u.end,x,y);
    gl.uniform1f(u.rate,jet?.rate??0);gl.uniform1f(u.height,jet?.height??0);gl.uniform1f(u.finish,jet?.finish?1:0);
    this.motion.solveVelocity(jet);
    gl.uniform1f(u.surfaceShare,this.motion.surfaceShare);
    for(let k=0;k<this.motion.a.length;k++){
      this.packed[4*k]=Math.round(128+32*this.motion.a[k]);
      this.packed[4*k+1]=Math.round(128+32*this.motion.b[k]);
      this.packed[4*k+2]=Math.round(255*this.motion.plume[k]);
    }
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.field);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,60,60,gl.RGBA,gl.UNSIGNED_BYTE,this.fieldBytes);
    gl.uniform1i(u.field,1);gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.targets[this.index].tex);this.index^=1;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.targets[this.index].fb);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  render(){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(this.display);gl.uniform1f(this.bulkLocation,this.motion.bulk);gl.bindTexture(gl.TEXTURE_2D,this.targets[this.index].tex);gl.drawArrays(gl.TRIANGLES,0,3);}
}
