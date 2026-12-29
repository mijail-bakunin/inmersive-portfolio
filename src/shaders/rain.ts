// World-space drop impacts. Neighbor cells let each expanding ring cross cell edges.
export const rainRipples = `
vec2 dropHash(vec2 p) {
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yxz+33.33);
  return fract((h.xx+h.yz)*h.zy);
}
vec2 rainNormal(vec2 p, float clock) {
  const float cell=1.12;
  vec2 grid=floor(p/cell), local=fract(p/cell);
  vec2 slope=vec2(0.);
  for(int y=-1;y<=1;y++) {
    for(int x=-1;x<=1;x++) {
      vec2 offset=vec2(float(x),float(y));
      vec2 seed=dropHash(grid+offset);
      vec2 delta=(local-offset-(.13+.74*seed))*cell;
      float r=length(delta);
      float age=fract(clock*(.51+seed.x*.34)+seed.y*13.7);
      float radius=age*.53;
      float d=r-radius;
      float front=exp(-abs(d)*24.);
      float tail=(1.-smoothstep(.02,.17,-d))*step(d,0.);
      float wave=sin(d*92.)*(front+tail*.55)*(1.-age)*smoothstep(0.,.055,age);
      slope+=delta/max(r,.001)*wave;
    }
  }
  return slope;
}
`
