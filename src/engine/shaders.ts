export const surfaceVertex = `
varying vec2 vUv;
varying vec3 vN,vPos,vLocal;
uniform sampler2D day;
void main(){
 vUv=uv;vLocal=normal;
 vN=normalize(normalMatrix*normal);
 float mountain=texture2D(day,uv).r;
 vec4 p=modelViewMatrix*vec4(position+normal*mountain*.0018,1.);
 vPos=p.xyz;
 gl_Position=projectionMatrix*p;
}`
export const surfaceFragment = `
varying vec2 vUv;
varying vec3 vN,vPos,vLocal;
uniform sampler2D night,day,clouds,areas,palette;
uniform vec3 origin,cityNormal,peerNormal;
uniform float focusCity,focusPeer;
uniform float time,beat,intro,shock,borders,detail,dim,stress;
uniform vec3 tint;
void main(){
 vec3 n=normalize(vN),eye=normalize(-vPos);
 vec3 sun=normalize(vec3(-.8+.35*sin(time*.015),.56,-.52+.28*sin(.024*time)));
 float s=dot(n,sun),light=smoothstep(-.36,.62,s);
 float limb=1.-max(dot(n,eye),0.);
 vec3 tex=texture2D(day,vUv).rgb;
 vec3 nt=texture2D(night,vUv,-.68).rgb;
 vec3 area=texture2D(areas,vUv).rgb;
 float land=area.g;
 float fade=1.-smoothstep(.62,1.,limb);
 float rock=dot(tex,vec3(.52,.38,.1));
 float relief=clamp((rock-texture2D(day,vUv+vec2(.0008,.0005)).r),-.22,.22);
 vec3 sea=vec3(.012,.05,.098)+vec3(.038,.165,.315)*tex.b;
 vec3 continent=vec3(.032,.064,.102)+vec3(.26,.34,.38)*(rock*1.35+relief*.54+nt.b*.55);
 vec3 base=mix(sea,continent,land)*(.64+light*.96+n.y*.16);
 base+=vec3(.3,.46,.64)*pow(max(dot(reflect(-sun,n),eye),0.),23.)*(1.-land);
 vec2 shift=vec2(time*.00027,0.);
 float cloud=texture2D(clouds,vUv+shift).r;
 float shadow=texture2D(clouds,vUv+shift+vec2(.0014,-.001)).r;
 base*=1.-.26*detail*shadow*light;
 base+=cloud*vec3(.39,.48,.6)*(.19+light*.72)*detail;
 float lamps=max(0.,nt.r-.038-nt.b*.46);
 float bloom=max(0.,texture2D(night,vUv,2.2).r-.083);
 float zone=vUv.x>.65?0.:vUv.x>.4?.6:1.2;
 float ignite=smoothstep(1.68+zone,2.7+zone,intro);
 vec3 lights=vec3(1.,.67,.29)*pow(lamps,.77)*2.25+vec3(.46,.65,.9)*pow(lamps,2.)+vec3(1.,.46,.1)*bloom*.83;
 base+=lights*ignite*(1.-light*.48)*(.74+.26*fade);
 vec4 data=texture2D(palette,vec2((area.r*255.+.5)/256.,.5));
 base*=mix(1.,.44,dim*(1.-step(.05,data.a)));
 base=mix(base,base*.63+data.rgb*data.a,land*step(.02,data.a));
 base+=vec3(.53,.75,.89)*area.b*borders*.39;
 float dist=acos(clamp(dot(vLocal,origin),-1.,1.));
 float cityDist=1.-dot(vLocal,cityNormal);
 float peerDist=1.-dot(vLocal,peerNormal);
 float focus=max(exp(-6.*cityDist),focusPeer*exp(-6.*peerDist));
 base*=mix(1.,.47+.53*focus,focusCity);
 base+=vec3(1.,.52,.15)*focusCity*.095*exp(-86.*cityDist);
 base+=vec3(.62,.05,.04)*stress*exp(-dist*1.15);
 base+=vec3(1.,.28,.11)*exp(-abs(dist-shock)*32.)*(1.-smoothstep(2.2,3.2,shock))*step(0.,shock);
 vec3 rim=mix(tint,vec3(.44,.78,1.),.45);
 base=base*(1.-.52*pow(limb,3.))+rim*(.35*pow(limb,3.)+1.14*pow(limb,12.))*(.67+.38*n.y+.15*beat);
 gl_FragColor=vec4(base*smoothstep(.6,2.45,intro),1.);
}`
export const haloVertex = `
varying vec3 normalView,view;
void main(){
 normalView=normalMatrix*normal;
 vec4 p=modelViewMatrix*vec4(position,1.);
 view=-p.xyz;
 gl_Position=projectionMatrix*p;
}`
export const haloFragment = `
varying vec3 normalView,view;
uniform vec3 tint;
uniform float beat,intro,stress;
void main(){
 vec3 n=normalize(normalView);
 float q=dot(n,normalize(view));
 float d=abs(sqrt(max(0.,1.-q*q))*1.28-1.);
 float halo=.83*exp(-d*152.)+.27*exp(-d*36.)+.078*exp(-d*10.);
 vec3 col=mix(tint,vec3(.99,.34,.18),stress*.76);
 float dawn=exp(-5.*abs(n.x-.28))*max(n.y,0.)*smoothstep(0.,.83,intro)*(1.-smoothstep(1.,3.,intro));
 gl_FragColor=vec4(col*halo*(.86+n.y*.39+beat*.18)*smoothstep(.87,2.,intro)+vec3(1.,.74,.39)*dawn*exp(-d*95.)*2.,0.);
}`
export const flowVertex = `
varying float p;
void main(){
 p=uv.x;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export const flowFragment = `
varying float p;
uniform vec3 color;
uniform float speed,time,offset,strength,shine,intro;
void main(){
 float phase=time*speed+offset;float t=fract(phase+.025*sin(phase*6.283185));
 float tail=fract(t-p);
 float streak=exp(-tail*16.)+exp(-abs(p-t)*350.)*2.65;
 float h=.23+.34*sin(p*3.14159);
 float alpha=(h+streak*1.9)*strength*shine*smoothstep(p,p+.3,(intro-2.25-offset)*.98);
 gl_FragColor=vec4(color*alpha,0.);
}`
export const starVertex = `
attribute float size;
attribute vec3 hue;
varying vec3 vColor;
uniform float scale,time;
void main(){
 vColor=hue*(.88+.12*sin(time*.34+position.y*23.));
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=scale*size;
}`
export const starFragment = `
varying vec3 vColor;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(vColor*(exp(-d*d*26.)+.14*exp(-d*4.)),0.);
}`
export const deepSpaceVertex = `
varying vec2 vUv;
void main(){
 vUv=uv;gl_Position=vec4(position.xy, .99998,1.);
}`
export const deepSpaceFragment = `
varying vec2 vUv;
uniform sampler2D clouds;
uniform float time,intro;
uniform vec3 tint;
void main(){
 vec2 p=vUv-.5;
 float a=.068*sin(7.*p.x+.2)+.07*cos(11.*p.y);
 vec2 coord=vec2(p.x*.58+time*.00028,.6*p.y+.12*a);
 float veil=texture2D(clouds,coord).r;
 float haze=texture2D(clouds,coord*.47+.3).r;
 float band=exp(-abs(p.y-.52*p.x+a*.51)*9.);
 float edge=max(0.,1.-length(p*vec2(1.36,1.7)));
 vec3 col=vec3(.013,.024,.042)+tint*(.11*edge+.022*veil);
 col+=mix(vec3(.23,.41,.73),tint,.46)*band*(.046+veil*.24+haze*.18);
 gl_FragColor=vec4(col*mix(.32,1.,smoothstep(0.,4.,intro)),1.);
}`
