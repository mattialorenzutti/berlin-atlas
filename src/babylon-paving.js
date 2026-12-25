// All three plaza meshes have metre UVs in the hall frame. Compute the
// tangent basis before tracing so filtering stays stable near recessed seams.
export const graniteShader=`
float stoneHash(vec2 id){
  vec3 p=fract(id.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
void granite(inout vec3 base,inout vec3 n,inout float rough,out float occlusion,
             vec3 ray,float distanceM){
  vec2 dx=dFdx(tex),dy=dFdy(tex);
  vec3 a=cross(dFdy(point),n),b=cross(n,dFdx(point));
  vec3 t=normalize(a*dx.x+b*dy.x);
  vec3 bit=normalize(a*dx.y+b*dy.y);
  mat3 basis=mat3(t,bit,n);
  vec2 uv=tex;
  vec2 footprint=(abs(dx)+abs(dy))*5.;
  float span=max(footprint.x,footprint.y);
  float fade=1.-smoothstep(.08,.55,span);
  #ifdef PARALLAX
  if(distanceM<12.){
    vec3 view=(-ray)*basis;
    float strength=1.-smoothstep(6.,12.,distanceM);
    vec2 stepUV=-view.xy/max(view.z,.16)*(.025/5.)*strength;
    float layers=ceil(mix(12.,6.,clamp(view.z,0.,1.)));
    float mip=max(0.,log2(1024.*max(length(dx),length(dy)))-.7);
    float previous=.8-textureLod(roughMap,uv,mip).a;
    if(previous>0.){
      for(int i=1;i<=12;i++){
        float depth=float(i)/layers;
        float gap=.8-textureLod(roughMap,uv+stepUV*depth,mip).a-depth;
        if(gap<=0.){
          uv+=stepUV*(float(i-1)+previous/(previous-gap))/layers;
          break;
        }
        previous=gap;
      }
    }
  }
  #endif
  vec4 arm=textureGrad(roughMap,uv,dx,dy);
  vec3 pigment=textureGrad(albedo,uv,dx,dy).rgb;
  vec3 normal=textureGrad(relief,uv,dx,dy).xyz*2.-1.;
  vec2 slab=floor((uv-vec2(.095,0.))*5.);
  float tone=(stoneHash(slab)-.5)*fade;
  float warmth=(stoneHash(slab+17.)-.5)*fade;
  float joint=1.-smoothstep(.3,.72,arm.a);
  vec3 stone=mix(pow(pigment,vec3(1.1)),vec3(.40,.34,.28),.72*smoothstep(.035,.18,span));
  base*=stone*vec3(1.15,1.19,1.22)*(1.+.34*tone+vec3(.13,.025,-.12)*warmth);
  base*=1.-.48*joint;
  occlusion=mix(1.,arm.r,.87)*(1.-.22*joint);
  rough=clamp(arm.g-.19+.21*tone+.17*joint,.36,.96);
  normal.xy*=1.72*fade;
  n=normalize(basis*normal);
}
`;
