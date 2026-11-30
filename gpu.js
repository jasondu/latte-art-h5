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
      uniform vec2 path[5];
      uniform int segments;
      uniform bool etching;
      float footprint(float along,float side2,float span,float r){
        float r2=r*r,peak=1.-side2/r2;
        if(peak<=0.)return 0.;
        if(span<1e-8)return peak;
        float reach=r*sqrt(peak),lo=max(-reach,-along),hi=min(reach,span-along);
        return hi>lo ? (hi-lo)/span*(peak-(hi*hi+hi*lo+lo*lo)/(3.*r2)) : 0.;
      }
      uniform float rate,height,finish,surfaceShare,deepShare,sliding,sweepMix,fastCore,nozzleScale;
      uniform sampler2D field;
      void main(){
        vec2 flowUV=vec2(uv.x,1.-uv.y);
        vec2 drift=texture(field,flowUV).rg/vec2(textureSize(field,0));
        drift=texture(field,flowUV-.5*drift).rg/vec2(textureSize(field,0));
        drift.y=-drift.y;
        float thickness=texture(state,uv).z;
        float broad=1.-height;
        vec2 sz=vec2(textureSize(state,0)),px=1./sz;
        float radius=(.003+(.015+.037*broad*broad)*sqrt(rate))*broad*broad+(.00135+.0009*rate)*height;
        radius*=1.-.2*sliding;
        float depositRadius=length(vec2(radius*(1.-.32*fastCore)*nozzleScale,.65*px.x));
        float suspendedRadius=length(vec2(2.4*radius,.009*height));
        float toneRadius=max(3.3*radius,suspendedRadius);
        vec2 trace=uv-drift;
        float rimDose=0.,dose=0.,bubbleDose=0.,toneDose=0.,weight=1./float(segments);
        float lift=smoothstep(.2,.83,height);
        bool moving=false;
        for(int j=0;j<4;j++){
          if(j>=segments || rate<=0.)break;
          vec2 line=path[j+1]-path[j],delta=uv-path[j];
          float span=length(line);
          vec2 dir=line/max(span,1e-8);
          float along=dot(delta,dir),side=dot(delta,vec2(-dir.y,dir.x));
          float side2=span<1e-8 ? dot(delta,delta) : side*side;
          float t=(float(j)+clamp(along/max(span,1e-8),0.,1.))*weight;
          float taper=1.-finish*.94*t;
          dose+=weight*taper*footprint(along,side2,span,depositRadius*taper);
          if(sliding>0.)rimDose+=weight*footprint(along,side2,span,depositRadius*2.3);
          bubbleDose+=weight*footprint(along,side2,span,suspendedRadius);
          toneDose+=weight*footprint(along,side2,span,toneRadius);
          float pickup=clamp(thickness*2.,0.,1.);
          trace-=line*(1.-lift)*pickup*pickup*height*height*.86*footprint(along,side2,span,.012+.026*broad);
          moving=moving || span>1e-6;
        }
        if(moving && lift>0.){
          // Follow the disturbed surface backwards through the substeps.
          float core=.006*(.45+sqrt(rate)),edge=.028*(.45+sqrt(rate));
          for(int j=3;j>=0;j--){
            if(j>=segments)continue;
            vec2 delta=path[j+1]-path[j],offset=trace-path[j+1];
            vec2 axis=delta/max(length(delta),1e-8);
            offset-=axis*clamp(dot(offset,axis),0.,min(.025,float(segments)*length(delta)));
            float r2=dot(offset,offset);
            if(r2>9.*edge*edge)continue;
            float drag=1.-(1.-exp(-r2/(core*core)))*(1.-.75*exp(-r2/(edge*edge)));
            trace-=delta*lift*drag;
          }
        }
        if(etching){
          // Match the CPU solver: drag the surface backward through the needle's wake.
          for(int j=3;j>=0;j--){
            if(j>=segments)continue;
            vec2 line=path[j+1]-path[j],offset=trace-path[j];
            float span=length(line);
            if(span<1e-6)continue;
            vec2 axis=line/span;
            offset-=axis*clamp(dot(offset,axis),0.,span);
            float weight=max(0.,1.-dot(offset,offset)/(.023*.023));
            trace-=line*(weight*weight*.94*min(1.,.021/span));
          }
        }
        float c=texture(state,trace).z;
        vec2 f=fract(trace*sz-.5), near=(floor(trace*sz)+.5)*px;
        float mid=texture(state,near).z;
        vec2 lap=vec2(texture(state,near+vec2(px.x,0)).z+texture(state,near-vec2(px.x,0)).z,
                      texture(state,near+vec2(0,px.y)).z+texture(state,near-vec2(0,px.y)).z)-2.*mid;
        vec2 origin=(floor(trace*sz-.5)+.5)*px;
        vec4 neighbors=vec4(texture(state,origin).z,texture(state,origin+vec2(px.x,0)).z,
                            texture(state,origin+vec2(0,px.y)).z,texture(state,origin+px).z);
        c=clamp(c-.45*dot(f*(1.-f),lap),min(min(neighbors.x,neighbors.y),min(neighbors.z,neighbors.w)),
                 max(max(neighbors.x,neighbors.y),max(neighbors.z,neighbors.w)));
        c*=exp(-.6*rate*sliding*max(0.,rimDose-dose));
        c*=exp(-.22*rate*sweepMix*dose);
        float opticalDepth=dose*(.34+.60*rate)*(1.+3.*fastCore);
        float thick=(moving ? 1.-exp(-opticalDepth/nozzleScale) : opticalDepth)*(1.-.25*sweepMix*(1.-fastCore));
        float fine=dose*(.24+.38*rate);
        float suspended=texture(state,trace).g;
        suspended+=(1.-suspended)*rate*deepShare*(.52-.45*height)*bubbleDose;
        float rise=suspended*.085;
        c=mix(c,1.,step(.00001,rate)*surfaceShare*mix(thick,fine,height));
        // A little mixed coffee travels beneath the visible foam at the impact.
        float tone=texture(state,trace).a;
        float blend=rate*broad*.12*toneDose*(1.-.60*sweepMix);
        color=vec4(texture(field,vec2(uv.x,1.-uv.y)).b,suspended-rise,mix(c,1.,rise),mix(tone,.87,blend));
      }`);
    this.display=program(`uniform float bulk; void main(){
      float foam=texture(state,uv).z,r=length(uv-.5);
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      vec3 espresso=mix(vec3(.55,.29,.12),vec3(.72,.45,.22),smoothstep(.06,.48,r));
      espresso=mix(espresso,vec3(.84,.65,.49),clamp(bulk+.85*(1.-exp(-3.*texture(state,uv).r)),0.,1.));
      espresso+=vec3(.21,.157,.105)*(texture(state,uv).a-.5);
      color=vec4(mix(espresso,vec3(.995,.967,.89),smoothstep(.008,0.82,foam))+(grain-.5)*.013,1);
    }`);
    this.bulkLocation=gl.getUniformLocation(this.display,'bulk');
    this.uniforms=Object.fromEntries(['path[0]','segments','etching','field','rate','height','finish','surfaceShare','deepShare','sliding','sweepMix','fastCore','nozzleScale'].map(k=>[k,gl.getUniformLocation(this.update,k)]));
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
    this.fieldData=new Float32Array(this.motion.a.length*4);
    this.field=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.field);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,60,60);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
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
  step(jet,needlePath){
    const gl=this.gl,u=this.uniforms;
    const x=jet?.x??0,y=1-(jet?.y??0),sx=jet?.fromX??x,sy=1-(jet?.fromY??jet?.y??0);
    gl.useProgram(this.update);
    const points=needlePath ?? jet?.path ?? [{x:sx,y:1-sy},{x,y:1-y}];
    gl.uniform2fv(u['path[0]'],new Float32Array(points.flatMap(p=>[p.x,1-p.y])));
    gl.uniform1i(u.segments,points.length-1);gl.uniform1i(u.etching,needlePath?1:0);
    gl.uniform1f(u.rate,jet?.rate??0);gl.uniform1f(u.height,jet?.height??0);gl.uniform1f(u.finish,jet?.finish?1:0);
    this.motion.solveVelocity(jet);
    gl.uniform1f(u.sweepMix,this.motion.sweepMix);
    gl.uniform1f(u.fastCore,this.motion.fastCore);
    gl.uniform1f(u.nozzleScale,this.motion.nozzleScale);
    gl.uniform1f(u.sliding,this.motion.sliding);
    gl.uniform1f(u.deepShare,this.motion.deepShare);
    gl.uniform1f(u.surfaceShare,this.motion.surfaceShare);
    for(let k=0;k<this.motion.a.length;k++){
      this.fieldData[4*k]=this.motion.a[k];
      this.fieldData[4*k+1]=this.motion.b[k];
      this.fieldData[4*k+2]=this.motion.plume[k];
    }
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.field);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,60,60,gl.RGBA,gl.FLOAT,this.fieldData);
    gl.uniform1i(u.field,1);gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.targets[this.index].tex);this.index^=1;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.targets[this.index].fb);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  render(){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(this.display);gl.uniform1f(this.bulkLocation,this.motion.bulk);gl.bindTexture(gl.TEXTURE_2D,this.targets[this.index].tex);gl.drawArrays(gl.TRIANGLES,0,3);}
}
