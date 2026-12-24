// GLSL for the Kerr black hole ray tracer (WebGL 2 / GLSL ES 3.00).
//
// Units: G = c = M = 1. Every pixel is one photon path, integrated backwards
// from the camera in Mino time. State: unit vector `n` and `w = 1/r`.
//   w'' = (a² − K)w + 3Cw² − 2a²q w³
//   n'' = a²u ẑ − (K + 2a²u²)n,  u = n.z
//   χ'  = a(2r − ab)/(r² − 2r + a²)   (extra twist from frame dragging)
// with K = q + b², C = (b − a)² + q; b and q are the ray's conserved quantities.
//
// After James, von Tunzelmann, Franklin & Thorne, CQG 32 (2015) 065001,
// arXiv:1502.03808. Independent implementation; the disk look is our own.

export const vert = `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const frag = `
precision highp float;precision highp int;
in vec2 vUv;out vec4 outColor;
uniform vec2 uRes;uniform float uA,uR,uTheta,uPhi,uTemp,uTime,uIn,uBend,uShift,uDisk,uGrid;
const float OUT=13.;

float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hash3(vec2 p){return vec3(hash(p),hash(p+17.3),hash(p+41.7));}
float noise(vec2 p,float wrap){ // periodic in x
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float x0=mod(i.x,wrap),x1=mod(i.x+1.,wrap);
  return mix(mix(hash(vec2(x0,i.y)),hash(vec2(x1,i.y)),f.x),mix(hash(vec2(x0,i.y+1.)),hash(vec2(x1,i.y+1.)),f.x),f.y);
}
// Planck's law at red, green and blue wavelengths
vec3 planck(float T){
  vec3 l=vec3(.61,.55,.465);
  return 1./(l*l*l*l*l*(exp(min(14388./(l*T),60.))-1.));
}
float streaks(float r,float ph,float t){
  float a=(ph-t/(pow(r,1.5)+uA))/6.2831853;
  return .5*noise(vec2(a*7.,r*2.6),7.)+.3*noise(vec2(a*19.,r*7.+9.),19.)+.2*noise(vec2(a*43.,r*17.+31.),43.);
}
vec4 disk(float r,float ph,float b,float eCam){
  if(r<uIn||r>OUT)return vec4(0.);
  float T=pow(uIn/r,.75)*pow(max(1.-sqrt(uIn/r),0.),.25)/.488;
  float g=1.;
  if(uShift>.5&&uBend>.5){
    float s=sqrt(r),O=1./(r*s+uA);
    float ut=(r*s+uA)/(pow(r,.75)*sqrt(max(r*s-3.*s+2.*uA,1e-4)));
    g=eCam/(ut*(1.-O*b));
  }
  // two crossfaded layers keep the shear from winding up for ever
  float P=60.,k=fract(uTime/P),k2=fract(k+.5);
  float n=mix(streaks(r,ph,k2*P),streaks(r+40.,ph,k*P),1.-abs(2.*k-1.));
  // own look: clean lanes between bright ringlets, and a slow two-armed wave
  float lanes=smoothstep(-.75,.35,sin(r*2.4+1.2*sin(r*.9)));
  float arms=.72+.28*sin(2.*(ph-uTime*.02)+5.*log(r));
  float d=smoothstep(.2,.78,n)*mix(.25,1.,lanes)*arms;
  float edge=smoothstep(uIn,uIn+.25,r)*(1.-smoothstep(OUT*.55,OUT,r));
  vec3 c=planck(max(T*g*uTemp,400.))/planck(uTemp).g;
  c=max(mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.9),0.); // richer colour than the eye would see
  return vec4(c*(.2+1.7*d)*.95,clamp(edge*(.12+1.1*d),0.,.96));
}
vec3 cubeUv(vec3 d){
  vec3 a=abs(d);
  if(a.x>=a.y&&a.x>=a.z)return vec3(d.yz/a.x,d.x>0.?0.:1.);
  if(a.y>=a.z)return vec3(d.xz/a.y,d.y>0.?2.:3.);
  return vec3(d.xy/a.z,d.z>0.?4.:5.);
}
vec3 uncube(vec3 c){
  vec3 d;float f=c.z,s=mod(f,2.)<.5?1.:-1.;
  if(f<1.5)d=vec3(s,c.xy);else if(f<3.5)d=vec3(c.x,s,c.y);else d=vec3(c.xy,s);
  return normalize(d);
}
// A star is a point: find where it lands in this pixel's neighbourhood and scale its
// brightness by how much the lens magnifies that patch of sky.
vec3 stars(vec3 d,vec3 dx,vec3 dy,float N,float px){
  vec3 c=cubeUv(d);vec2 cell=floor((c.xy*.5+.5)*N);vec3 sum=vec3(0.);
  float xx=dot(dx,dx),yy=dot(dy,dy),xy=dot(dx,dy),det=max(xx*yy-xy*xy,1e-20);
  float mag=min(px*px/sqrt(det),12.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 q=cell+vec2(i,j);
    if(q.x<0.||q.y<0.||q.x>=N||q.y>=N)continue;
    vec3 h=hash3(q+c.z*131.+N);
    vec3 e=uncube(vec3((q+.15+.7*h.xy)/N*2.-1.,c.z))-d;
    float ex=dot(e,dx),ey=dot(e,dy);
    vec2 o=vec2(yy*ex-xy*ey,xx*ey-xy*ex)/det;
    float m=pow(h.z,14.)*3.+.02;
    vec3 tint=mix(vec3(1.,.8,.62),vec3(.65,.8,1.),hash(q+7.7));
    sum+=tint*m*mag*exp(-dot(o,o)*1.3);
  }
  // where one pixel covers a wide patch of sky, single stars only make noise
  return sum*(1.-smoothstep(.02,.07,max(sqrt(xx),sqrt(yy))));
}
vec3 sky(vec3 d,vec3 dx,vec3 dy,float px){
  if(uGrid>.5){
    vec2 s=vec2(atan(d.y,d.x),asin(clamp(d.z,-1.,1.)))*57.29578/15.;
    float fw=max(length(dx),length(dy))*57.29578/15.;
    vec2 e=abs(fract(s+.5)-.5);
    float cz=max(sqrt(1.-d.z*d.z),.03);
    float l=max(1.-smoothstep(.02,.02+1.5*fw,e.x*cz),1.-smoothstep(.02,.02+1.5*fw,e.y));
    vec3 tone=d.z>0.?vec3(.23,.51,.96):vec3(.1,.7,.6);
    float chk=mod(floor(s.x)+floor(s.y),2.);
    return tone*(.05+.07*chk+.55*l);
  }
  vec3 pole=normalize(vec3(.5,.3,.8));float h=dot(d,pole);
  vec3 c=cubeUv(d);
  float cloud=noise(c.xy*5.+c.z*9.,997.)*.6+noise(c.xy*13.+c.z*9.,997.)*.4;
  vec3 haze=vec3(.05,.075,.15)*exp(-h*h*14.)*(.25+cloud);
  return haze+stars(d,dx,dy,34.,px)+.45*stars(d,dx,dy,90.,px);
}
void main(){
  float asp=uRes.x/uRes.y,F=2.15*min(1.,asp*.92);
  vec2 p=(vUv*2.-1.)*vec2(asp,1.);p.y+=.2;
  vec3 N=normalize(vec3(-F,-p.y,p.x)); // components along r, theta, phi
  float M=uBend,a=uA*uBend,r=uR,st=sin(uTheta),ct=cos(uTheta);
  float D=r*r-2.*M*r+a*a,rho=sqrt(r*r+a*a*ct*ct);
  float big=sqrt((r*r+a*a)*(r*r+a*a)-a*a*D*st*st);
  float alpha=rho*sqrt(D)/big,om=2.*M*a*r/(big*big),vs=big/rho; // vs * sin(theta) = cylinder radius
  float E=alpha-om*vs*st*N.z;                  // photon arrives along -N
  float bs=-vs*N.z/E,b=bs*st,pt=-rho*N.y/E;
  float K=pt*pt+bs*bs-a*a*ct*ct,q=K-b*b;
  vec3 th=vec3(ct*cos(uPhi),ct*sin(uPhi),-st),ph=vec3(-sin(uPhi),cos(uPhi),0.);
  vec3 n=vec3(st*cos(uPhi),st*sin(uPhi),ct);
  // state x = (n, w), v = dx/dtau, stepped backwards in time
  vec4 x=vec4(n,1./r),v=vec4(pt*th+bs*ph,sqrt(D)*rho*N.x/E/(r*r));
  float C=M*((b-a)*(b-a)+q),a2=a*a,chi=0.,wH=1./(1.+sqrt(1.-uA*uA));
  float h=-.085/sqrt(max(K,0.)+a2+1.);
  #define ACC(s) vec4(vec3(0.,0.,a2*s.z)-(K+2.*a2*s.z*s.z)*s.xyz,((a2-K)+(3.*C-2.*a2*q*s.w)*s.w)*s.w)
  vec3 col=vec3(0.),dir=vec3(0.,0.,1.);float trans=1.;bool out_=false;
  for(int i=0;i<190;i++){
    vec4 k1=ACC(x),m=x+.5*h*v+.125*h*h*k1,k2=ACC(m),e=x+h*v+.5*h*h*k2,k3=ACC(e);
    vec4 y=x+h*v+h*h/6.*(k1+2.*k2);
    float dchi=h*a*(2.*m.w-a*b*m.w*m.w)/(1.-2.*M*m.w+a2*m.w*m.w);
    if(uDisk>.5&&x.z*y.z<0.){
      float f=x.z/(x.z-y.z);
      vec4 s=x+f*h*v+.5*f*f*h*h*k1;
      f=clamp(f-s.z/(h*(v.z+f*h*k1.z)),0.,1.);
      s=x+f*h*v+.5*f*f*h*h*k1;
      if(s.w>0.&&s.w<wH){
        vec4 c=disk(1./s.w,atan(s.y,s.x)+chi+f*dchi,b,1./E);
        col+=trans*c.a*c.rgb;trans*=1.-c.a;
      }
    }
    if(y.w<=0.){float f=x.w/(x.w-y.w);dir=normalize(mix(x.xyz,y.xyz,f));chi+=f*dchi;out_=true;break;}
    if(y.w>=wH*.998)break;
    chi+=dchi;v+=h/6.*(k1+4.*k2+k3);x=y;
  }
  float c=cos(chi),s=sin(chi);
  dir=vec3(c*dir.x-s*dir.y,s*dir.x+c*dir.y,dir.z);
  vec3 dx=dFdx(dir),dy=dFdy(dir);
  if(out_&&trans>.01)col+=trans*sky(dir,dx,dy,2./(uRes.y*F));
  outColor=vec4(min(col,vec3(40.)),1.);
}`;

// Glow from the mip chain, then tone mapping.
export const post = `
precision highp float;in vec2 vUv;out vec4 outColor;uniform sampler2D tMap;uniform vec2 uRes;uniform float uGlow;
vec3 blur(float l){vec2 s=exp2(l)/uRes;vec3 c=vec3(0.);float t=0.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){float w=exp(-.45*float(i*i+j*j));c+=w*textureLod(tMap,vUv+vec2(i,j)*s,l).rgb;t+=w;}return c/t;}
void main(){
  vec3 c=textureLod(tMap,vUv,0.).rgb;
  c+=uGlow*(.10*blur(2.)+.08*blur(4.)+.05*blur(6.));
  c=c*(1.+c*.04)/(1.+c*.62);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  outColor=vec4(c+(n-.5)/255.,1.);
}`;
