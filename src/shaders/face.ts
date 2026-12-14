export const faceVertex = `
uniform float time,amount,pressure,phase;
uniform vec2 cursor;
varying vec3 pt,nn,view;
varying vec2 tex;
varying float field;
#ifdef DUST
attribute vec3 seed;
varying float sparkle;
#endif
float hash(vec2 p){return fract(sin(dot(p,vec2(13.11,73.983)))*4337.381);}
void main(){
 pt=position; tex=uv;
 vec3 p=pt;
 nn=normalMatrix*normal;
 float local=length(cursor-pt.xy);
 float ring=sin(18.*local-time*3.)*exp(-4.*local)*pressure;
 p+=normal*.042*ring;
 field=hash(floor(pt.xy*46.+pt.z*12.))*.45+.19+.31*sin(2.3*p.x+1.3*p.y)+.12*cos(p.y*5.7);
 float stripe=hash(vec2(floor(p.y*54.),0.));
 p.x+=step(.932,stripe)*smoothstep(.38,1.4,p.x)*(.021+.067*stripe)*smoothstep(.09,.31,abs(phase));
 #ifdef DUST
 float off=smoothstep(0.,1.,max(0.,amount*1.68-field*.58-seed.x*.23));
 p+=off*(vec3((seed.x-.47)*6.,(seed.y-.5)*4.,(seed.z-.5)*3.)+normal*.82);
 p.x+=off*.57*sin(time*1.4+seed.x*23.+position.y);
 float shed=step(.937,seed.z)*smoothstep(-.18,1.,pt.x);
 float drift=fract(.106*time+seed.y+phase);
 p+=shed*drift*(normal*.58+vec3(.76,.42*sin(position.x*17.+time),.13));
 float fieldHit=pressure*(1.-smoothstep(.08,1.05,local));
 float spray=fract(seed.x*14.+time*.56);
 float driftOut=spray*fieldHit*(1.-amount);
 p+=driftOut*(vec3((seed.y-.5)*2.4,(seed.z-.37)*2.45,.87)+normal*.54);
 sparkle=fieldHit*sin(3.14159*spray)*1.14+max(.64*shed*sin(3.14159*drift),smoothstep(.0,.082,amount)*(.15+off*.54+seed.z*.45));
 gl_PointSize=(1.12+seed.x*2.2+fieldHit*1.41);
 #endif
 vec4 mv=modelViewMatrix*vec4(p,1.);view=-mv.xyz;
 gl_Position=projectionMatrix*mv;
}`
export const faceFragment = `
varying vec3 pt,nn,view;
varying vec2 tex;
varying float field;
uniform float amount,part,phase,time,pressure,daylight;
uniform vec2 cursor;
uniform sampler2D rock;
void main(){
 vec3 n=normalize(nn)*(gl_FrontFacing?1.:-1.);
 vec2 uv=pt.xy*.41+pt.z*.082;
 vec3 a=texture2D(rock,uv).rgb,b=texture2D(rock,uv*2.8).rgb;
 if(amount>.015&&amount*1.26>field*.65+.17*a.r+.18*b.g)discard;
 float fracture=1.-smoothstep(.004,.021,abs(a.r+.115*b.r-.48));
 float weathered=.835+.247*a.r+.17*(b.g-.5)-.18*b.b-.136*fracture;
 float glow=pressure*(1.-smoothstep(.12,.96,length(cursor-pt.xy)));
 vec3 light=normalize(vec3(-.66,.78,.43));
 float diff=pow(max(dot(light,n),0.),1.32);
 float rim=pow(1.-max(0.,dot(n,normalize(view))),3.);
 vec3 c=(vec3(.151,.142,.144)+daylight*.105+vec3(.74,.706,.662)*diff+.12*max(n.y,0.))*weathered;
 if(part==2.)c*=.94+.06*smoothstep(.7,.9,tex.y);
 if(part==3.)c*=.83;
 c+=vec3(1.,.252,.05)*pow(max(0.,dot(n,normalize(vec3(-.45,-.84,.06)))),4.)*.62*weathered;
 vec3 silver=vec3(.82,.86,.94);
 float tech=smoothstep(.046,1.02,pt.x-.082*pt.y+phase*1.68+.084*sin(time*.63+pt.y));
 tech=max(tech,smoothstep(.015,.81,glow));
 vec2 q=tex*(part>0.?vec2(16.,9.):vec2(145.,79.));
 vec2 grid=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.00001));
 float wire=1.-smoothstep(.05,.91,min(grid.x,grid.y));
 c=mix(c,c*.17+silver*wire*(.83+glow*.59),tech*.975);
 float socket=length((vec2(abs(pt.x),pt.y)-vec2(.45,.28))*vec2(2.57,4.8));
 c*=.61+.39*smoothstep(.28,1.47,socket);
 c+=.23*glow*wire;
 float lip=abs(pt.y+.725+.008*cos(pt.x*14.)+.005*pow(abs(pt.x)/.45,2.));
 c*=1.-.44*(1.-smoothstep(.0,.022,lip))*(1.-smoothstep(.23,.43,abs(pt.x)))*step(.94,pt.z);
 c+=rim*mix(vec3(.55,.51,.45),silver,tech)*(part==0.?.34:.12);
 c+=silver*pow(max(0.,n.x),5.)*.195;
 float scan=exp(-abs(pt.y-1.9*sin(time*.31+phase*6.))*12.);
 c+=wire*scan*vec3(.64);
 gl_FragColor=vec4(c,1.);
}`
export const dustFragment = `
varying float sparkle;
uniform float daylight;
varying vec3 pt;
void main(){
 float dotMask=1.-smoothstep(.11,.5,length(gl_PointCoord-.5));
 vec3 col=mix(vec3(.98,.56,.29),vec3(.56,.41,.98),smoothstep(-.27,.46,pt.x));
 gl_FragColor=vec4(mix(col,vec3(.14),daylight),sparkle*dotMask);
}`
