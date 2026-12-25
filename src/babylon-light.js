import {graniteShader} from './babylon-paving.js';
import {elevationVertex,elevationFragment} from './elevations.js';

// Both the horizon and the distance fog share the same sky gradient.
const atmosphere=`
uniform vec3 sun;
uniform float late;
vec3 sky(vec3 ray){
  float glow=max(dot(ray,sun),0.);
  vec3 horizon=mix(vec3(.88,.91,.94),vec3(1.,.78,.59),late);
  vec3 zenith=mix(vec3(.22,.49,.77),vec3(.31,.42,.63),late);
  vec3 color=mix(horizon,zenith,pow(clamp(ray.y,0.,1.),.55));
  return color+vec3(1.,.77,.51)*(.25*pow(glow,12.)+.48*pow(glow,260.)+smoothstep(.99992,.99999,glow));
}`;

export const skyShader={
  vertexSource:`
    attribute vec2 position;
    uniform mat4 rays;
    varying vec3 ray;
    void main(){
      ray=(rays*vec4(position,1.,1.)).xyz;
      gl_Position=vec4(position,1.,1.);
    }`,
  fragmentSource:`
    precision highp float;
    varying vec3 ray;
    ${atmosphere}
    void main(){gl_FragColor=vec4(sky(normalize(ray)),1.);}`
};

export const vertexSource=`
attribute vec3 position;
#ifdef VISITOR
attribute vec3 normal;
varying vec3 visitorNormal;
#endif
#ifdef UV
attribute vec2 uv;
varying vec2 tex;
uniform vec4 mapping;
#endif
#ifdef COLORS
attribute vec3 instanceInk;
#endif
#ifdef INK
attribute vec3 ink;
#endif
#ifdef INSTANCES
attribute vec4 m0,m1,m2,m3;
#endif
#ifdef ELEVATION
attribute vec3 normal;
#define instanceMatrix mat4(m0,m1,m2,m3)
#define instanceColor instanceInk
${elevationVertex}
#endif
#if defined(FOLIAGE) && !defined(DEPTH)
attribute vec3 normal;
varying vec3 crownNormal;
#endif
#ifdef FOLIAGE
uniform float breeze;
#endif
#ifdef BLADES
attribute float bladeRange;
attribute vec3 normal;
uniform vec3 turfEye;
varying vec3 bladeNormal;
varying float bladeFade;
varying vec2 lawnUV;
#endif
uniform mat4 transform,world;
uniform vec4 tint;
varying vec4 paint;
varying vec3 point;
void main(){
  #ifdef UV
  tex=uv*mapping.xy+mapping.zw;
  #endif
  #ifdef ELEVATION
  elevationPosition();
  #endif
  vec4 p=vec4(position,1.);
  #ifdef INSTANCES
  #ifdef FOLIAGE
  // The centre is fixed to the twig. Apply the same motion to its shadow.
  float phase=m3.x*.53+m3.z*.19+position.y*.84;
  float flutter=sin(phase+breeze)+.33*sin(2.7*breeze+position.z*3.2);
  p.x+=.058*flutter*length(tex-.5)*smoothstep(2.,9.,position.y);
  #endif
  #ifdef BLADES
  float d=distance(turfEye,m3.xyz);
  bladeFade=1.-smoothstep(.42*bladeRange,bladeRange,d);
  p.y*=bladeFade;
  bladeNormal=normalize(mat3(world)*mat3(m0.xyz,m1.xyz,m2.xyz)*normal);
  lawnUV=vec2(m3.x,-m3.z)/12.;
  #endif
  p=mat4(m0,m1,m2,m3)*p;
  #endif
  #if defined(FOLIAGE) && !defined(DEPTH)
  crownNormal=normalize(mat3(world)*mat3(m0.xyz,m1.xyz,m2.xyz)*normal);
  #endif
  gl_Position=transform*p;
  point=(world*p).xyz;
  #ifdef VISITOR
  visitorNormal=mat3(world)*normal;
  #endif
  paint=tint;
  #ifdef COLORS
  paint.rgb*=instanceInk;
  #endif
  #ifdef INK
  paint.rgb*=ink;
  #endif
}`;

export const fragmentSource=`
precision highp float;
#ifdef UV
varying vec2 tex;
uniform sampler2D albedo,relief,roughMap,micro;
uniform vec4 detail;
uniform float cutout;
// The same silhouette must reach both cascades and the camera. Keep a
// rounded boundary even when mip filtering averages an entire leaf spray.
bool clipped(float alpha){
  #ifdef FOLIAGE
  float radius=length(tex-.5);
  float holes=.12*smoothstep(.15,.46,radius);
  return radius>.47 || alpha<cutout+holes;
  #else
  return alpha<cutout;
  #endif
}
#endif
#ifdef DEPTH
void main(){
  #ifdef UV
  if(clipped(texture2D(albedo,tex).a))discard;
  #endif
  float z=gl_FragCoord.z*255.;
  #ifdef FOLIAGE
  gl_FragColor=vec4(floor(z)/255.,fract(z),1.,1.);
  #else
  gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
  #endif
}
#else
varying vec4 paint;
varying vec3 point;
#ifdef VISITOR
varying vec3 visitorNormal;
#endif
#ifdef FOLIAGE
varying vec3 crownNormal;
#endif
#ifdef BLADES
varying vec3 bladeNormal;
varying float bladeFade;
varying vec2 lawnUV;
uniform sampler2D albedo;
#endif
#if defined(LAWN) || defined(BLADES)
// Sample the same sod at each tuft root and at the surface below it.
// Fixed footprints for blade clusters avoid texture shimmer on thin triangles.
vec3 sod(vec2 uv,float lod){
  vec2 warp=.13*sin(uv.yx*2.7)+.07*sin(uv*3.1+uv.yx);
  vec3 coarse=textureLod(albedo,mat2(.32,-.23,.23,.32)*uv,lod).rgb;
  vec3 swatch=textureLod(albedo,uv+warp,lod).rgb;
  vec3 strand=textureLod(albedo,mat2(5.1,2.3,-2.3,5.1)*uv,lod+1.).rgb;
  float stripe=sin(uv.x*8.3+.07*sin(uv.y*3.));
  float mowing=1.+.046*smoothstep(-.35,.35,stripe);
  return pow(mix(mix(swatch,coarse,.32),strand,.31),vec3(2.2))*vec3(.89,.84,.78)*mowing;
}
#endif
uniform vec2 fog;
uniform vec3 eye;
uniform mat4 light,farLight,midLight;
uniform float useMid;
uniform sampler2D shadows,farShadows,midShadows,environment;
uniform vec2 surface;
#ifdef ELEVATION
${elevationFragment}
#endif
uniform float pixel,lit,water;
${atmosphere}
float visibility(vec3 normal,mat4 light,sampler2D shadows,out float border){
  vec3 uv=(light*vec4(point,1.)).xyz*.5+.5;
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  border=smoothstep(.35,.485,edge);
  if(pixel==0. || edge>=.5 || uv.z>=1. || uv.z<=0.)return 1.;
  // Compare against the receiver plane at each texel, so angled surfaces
  // do not shadow themselves as the camera moves.
  vec3 axis=mat3(light)*normal;
  vec3 rowX=vec3(light[0].x,light[1].x,light[2].x);
  vec3 rowZ=vec3(light[0].z,light[1].z,light[2].z);
  float depthScale=length(rowZ)/length(rowX);
  vec2 slope=-axis.xy*axis.z/max(axis.z*axis.z,1.e-16)*depthScale*depthScale;
  slope=clamp(slope,vec2(-3.),vec2(3.));
  vec2 base=uv.xy/pixel-.5;
  // Quadratic weights give continuous shadow edges as the eye moves.
  vec2 f=fract(base+.5)-.5;
  // Blue tags canopy blockers. Widen the filter for sunlight crossing
  // several metres of air, leaving trunk and furniture contact edges crisp.
  float total=0.,canopyGap=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 offset=vec2(float(x),float(y))-f;
    vec3 tap=texture2D(shadows,uv.xy+offset*pixel).rgb;
    float z=dot(tap.rg,vec2(1.,1./255.));
    canopyGap=max(canopyGap,(uv.z-z)*tap.b);
    float receiver=uv.z+pixel*(dot(slope,offset)-.23*depthScale-.5*length(slope))-.0000155;
    vec2 falloff=max(vec2(0.),1.5-abs(offset));
    vec2 weight=mix(.75-offset*offset,.5*falloff*falloff,step(.5,abs(offset)));
    total+=weight.x*weight.y*step(receiver,z);
  }
  float spread=clamp(.00465*canopyGap/(pixel*depthScale),0.,3.);
  #ifndef FOLIAGE
  if(spread>.64){
    float soft=0.;
    for(int i=0;i<16;i++){
      float phi=float(i)*2.399963;
      vec2 offset=vec2(cos(phi),sin(phi))*sqrt((float(i)+.5)/16.)*spread;
      float z=dot(texture2D(shadows,uv.xy+offset*pixel).rg,vec2(1.,1./255.));
      soft+=step(uv.z+pixel*(dot(slope,offset)-.48*depthScale-.5*length(slope))-.0000155,z);
    }
    total=mix(total,soft/16.,.86*smoothstep(.64,1.8,spread));
  }
  #endif
  return total;
}
// Sample the half-float panorama with a wider footprint for rough finishes.
vec3 probe(vec3 r,float lod){
  vec2 uv=vec2(atan(r.z,r.x)*.15915494,asin(clamp(r.y,-1.,1.))*.31830989)+.5;
  return textureLod(environment,uv,lod).rgb;
}
#ifdef GRANITE
${graniteShader}
#endif
vec3 fresnelSchlick(vec3 f0,float cosine){
  return f0+(1.-f0)*pow(1.-clamp(cosine,0.,1.),5.);
}
void main(){
  vec3 delta=point-eye;
  vec3 ray=normalize(delta);
  float distanceToEye=length(delta);
  vec3 crossProduct=cross(dFdx(point),dFdy(point));
  vec3 face=crossProduct/max(length(crossProduct),.0000001);
  vec3 n=face;
  vec3 base=max(paint.rgb,vec3(0.));
  float opacity=paint.a;
  float metal=surface.x,rough=surface.y;
  #ifdef VISITOR
    n=normalize(visitorNormal);
    rough=.82;
    // Fine grain fixed to the surface, filtered out beyond pedestrian range.
    vec3 cell=floor(point*128.);
    vec3 hash=fract(cell*vec3(.1031,.1030,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float grain=fract((hash.x+hash.y)*hash.z)-.5;
    float weave=grain*(1.-smoothstep(2.,6.,distanceToEye));
    base=pow(base,vec3(.91))*(1.+.18*weave);
    rough+=.12*weave;
  #elif defined(BLADES)
    vec3 up=vec3(0.,1.,0.);
    face=up;
    n=normalize(mix(up,bladeNormal,bladeFade));
    vec3 variation=clamp(paint.rgb/vec3(.19,.33,.06),vec3(.36),vec3(1.8));
    base=sod(lawnUV,2.)*mix(vec3(1.),variation,bladeFade);
    rough=1.;
  #elif defined(LAWN)
    // At shallow angles a pixel covers a long strip of ground. Use its
    // area to filter the fine grain without smearing across the lawn.
    float area=abs(dFdx(tex.x)*dFdy(tex.y)-dFdy(tex.x)*dFdx(tex.y));
    float footprint=max(distanceToEye*.12,512.*sqrt(area));
    float lod=clamp(log2(max(1.,footprint)),0.,6.);
    base=sod(tex,lod);
    // Layer fine, differently oriented cut-grass grain over the middle
    // distance. The footprint grows with distance to suppress aliasing.
    vec3 grain=textureLod(albedo,tex*3.7,lod).rgb-vec3(.4,.53,.29);
    vec3 fleck=textureLod(albedo,mat2(8.,4.,-4.,8.)*tex,lod+.65).rgb-vec3(.4,.53,.29);
    base*=1.+1.45*grain.g+1.28*fleck.r;
    n=normalize(vec3(grain.g*1.7,1.,fleck.r*2.3));
    rough=1.;
  #elif defined(GRANITE)
    float stoneAO;
    granite(base,n,rough,stoneAO,ray,distanceToEye);
  #elif defined(UV)
    vec4 pigment=texture2D(albedo,tex);
    opacity*=pigment.a;
    if(clipped(opacity))discard;
    base*=mix(pigment.rgb,pow(pigment.rgb,vec3(2.2)),detail.w);
    #ifdef FOLIAGE
    n=normalize(crownNormal);
    #else
    rough*=mix(1.,texture2D(roughMap,tex).g,detail.z);
    // World-scale mineral grain below the resolution of the atlas swatches.
    if(distanceToEye<18. && detail.x>0.){
      vec3 weight=face*face;
      float fleck=dot(weight,vec3(texture2D(micro,point.zy*3.).r,
        texture2D(micro,point.xz*3.).r,texture2D(micro,point.xy*3.).r))-.88;
      float fade=1.-smoothstep(2.,18.,distanceToEye);
      base*=1.+fleck*fade*1.55;
      rough+=fleck*fade*.68;
    }
    // Cotangent frame from the actual UV gradients, including mirrored UVs.
    vec3 a=cross(dFdy(point),n),b=cross(n,dFdx(point));
    vec3 t=a*dFdx(tex).x+b*dFdy(tex).x;
    vec3 bit=a*dFdx(tex).y+b*dFdy(tex).y;
    vec2 xy=(texture2D(relief,tex).rg*2.-1.)*detail.xy;
    float factor=inversesqrt(max(1.e-18,max(dot(t,t),dot(bit,bit))));
    n=normalize(n+(t*xy.x+bit*xy.y)*factor);
    #endif
  #else
    if(lit>.5)base=pow(base,vec3(.79));
  #endif
  #ifdef ELEVATION
  base=elevationColor();
  rough=finish==1. ? .17 : finish==2. ? .38 : .83;
  metal=finish==2. ? .63 : 0.;
  #endif
  vec3 rgb=pow(base,vec3(1./2.2));
  if(lit<.5){
    gl_FragColor=vec4(mix(rgb,vec3(.071,.071,.078),smoothstep(fog.x,fog.y,1./gl_FragCoord.w)),opacity);
    return;
  }
  float edge,outer;
  float shade=visibility(face,light,shadows,edge);
  if(edge>0. && pixel>0. && useMid>.5){
    float intermediate=visibility(face,midLight,midShadows,outer);
    shade=mix(shade,intermediate,edge);
    edge=outer;
  }
  if(edge>0. && pixel>0.){
    float distant=visibility(face,farLight,farShadows,outer);
    shade=mix(shade,mix(distant,1.,outer),edge);
  }
  // Cook-Torrance with GGX microfacets and Schlick-GGX masking.
  rough=clamp(rough,.13,1.);
  vec3 h=normalize(sun-ray);
  float nl=max(dot(n,sun),0.),nv=max(dot(n,-ray),.001);
  float nh=max(dot(n,h),0.),vh=max(dot(-ray,h),0.);
  float alpha=rough*rough,k=(rough+1.)*(rough+1.)*.125;
  float d=nh*nh*(alpha*alpha-1.)+1.;
  float distribution=alpha*alpha/max(.000001,3.14159*d*d);
  float mask=.25/(mix(nl,1.,k)*mix(nv,1.,k));
  vec3 f0=mix(vec3(.04),base,metal);
  vec3 f=fresnelSchlick(f0,vh);
  vec3 diffuse=base*(1.-metal)*(1.-f);
  float direct=nl*shade;
  vec3 beam=mix(vec3(3.65,3.39,3.02),vec3(5.25,2.72,1.35),late);
  vec3 color=(diffuse*.31831+distribution*mask*f)*direct*beam;
  float contact=mix(.66,1.,smoothstep(0.,8.,point.y));
  #ifdef GRANITE
  contact=stoneAO;
  #endif
  // Integrate the sky away from the solar disc (already in the direct term).
  vec3 skyFill=.5*(probe(vec3(0.,.8,-.6),5.)+probe(vec3(0.,.8,.6),5.));
  vec3 fill=mix(probe(vec3(.8,-.6,0.),5.),skyFill,n.y*.5+.5);
  vec3 reflection=probe(reflect(ray,n),rough*6.);
  vec3 gloss=mix(fresnelSchlick(f0,nv),f0,rough);
  color+=contact*(diffuse*fill*.86+reflection*gloss*(1.-.52*rough));
  #if defined(BLADES) || defined(LAWN)
  // Fibrous turf has a broad diffuse response even at grazing angles.
  color=base*(fill*.79+beam*.31*direct+vec3(.05,.065,.026));
  #endif
  #ifdef FOLIAGE
  // Thin leaves transmit light from behind. Shade by crown direction, not
  // the flat triangles carrying the cutouts.
  float forwardScatter=pow(max(dot(ray,sun),0.),5.);
  float through=max(0.,-dot(n,sun))*(.43+.6*forwardScatter);
  float softSun=.11+.89*shade;
  vec3 transmission=vec3(1.22,1.03,.56)*through;
  color=base*(fill*.96+vec3(.12,.15,.07)+beam*.32*softSun*(nl+transmission));
  #endif
  if(water>.5 || (paint.b>paint.g*1.6 && paint.g>paint.r*3. && n.y>.98)){
    float ripple=.012*sin(point.x*.41+sin(point.z*.53))+.009*sin(point.z*1.9);
    vec3 reflected=reflect(ray,normalize(vec3(ripple,1.,ripple*.6)));
    float fresnel=.06+.7*pow(1.-abs(ray.y),3.);
    color=mix(vec3(.025,.115,.135)*(.7+direct),pow(sky(reflected),vec3(2.2)),fresnel);
    color+=beam*direct*pow(max(dot(reflected,sun),0.),240.);
  }
  // Filmic shoulder in linear space before conversion to display RGB.
  color*=.86;
  vec3 mapped=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
  rgb=pow(clamp(mapped,0.,1.),vec3(1./2.2));
  float haze=1.-exp(-1.1*distanceToEye/fog.y);
  haze=mix(haze,1.,smoothstep(fog.x,fog.y,distanceToEye));
  gl_FragColor=vec4(mix(rgb,sky(ray),haze),opacity);
}
#endif`;
