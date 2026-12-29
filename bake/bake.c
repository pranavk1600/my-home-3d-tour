// Path-traced daylight for the house: sky light and bounced sun, one value per texture patch cell.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <float.h>
typedef struct{float a[3],b[3],c[3];float ch;}Box; typedef struct{float a[3],b[3];int l,r,s,n;}Node;
static Box*B;static int nb;static Node N[32768];static int nn;
static float SUN[3];static float*CH=0,*CACHE=0;static int AW;static const float*look(int h,int A,float s,const float*P){int f=A*2+(s>0?0:1);const float*q=CH+16*((int)B[h].ch+f);int w=q[2],hh=q[3];float u=0,v=0;for(int k=0;k<3;k++){if(q[7+k]>0)u=(P[k]-q[4+k])/q[7+k];if(q[10+k]>0)v=(P[k]-q[4+k])/q[10+k];}int x=(int)(fminf(fmaxf(u,0),1)*(w-1)+.5f),y=(int)(fminf(fmaxf(v,0),1)*(hh-1)+.5f);return CACHE+3*((size_t)((int)q[1]+y)*AW+(int)q[0]+x);}static const float SE[3]={3.3f,3.05f,2.7f};
static const float GA[3]={.47f,.40f,.34f};
static float key[8192];static int ax;static int cmp(const void*x,const void*y){const Box*p=x,*q=y;float d=p->a[ax]+p->b[ax]-q->a[ax]-q->b[ax];return (d>0)-(d<0);}
static int build(int s,int n){int id=nn++;Node*o=&N[id];for(int k=0;k<3;k++){o->a[k]=1e9;o->b[k]=-1e9;for(int i=s;i<s+n;i++){o->a[k]=fminf(o->a[k],B[i].a[k]);o->b[k]=fmaxf(o->b[k],B[i].b[k]);}}
 o->s=s;o->n=n;if(n<=3)return id;float w=-1;for(int k=0;k<3;k++)if(o->b[k]-o->a[k]>w){w=o->b[k]-o->a[k];ax=k;}
 qsort(B+s,n,sizeof(Box),cmp);int m=n/2;o->n=0;int l=build(s,m),r=build(s+m,n-m);N[id].l=l;N[id].r=r;return id;}
static inline int slab(const float*a,const float*b,const float*o,const float*iv,float tm,float*t0,int*axi){float lo=-1e30f,hi=tm;int A=0;for(int k=0;k<3;k++){float p=(a[k]-o[k])*iv[k],q=(b[k]-o[k])*iv[k];if(p>q){float t=p;p=q;q=t;}if(p>lo){lo=p;A=k;}if(q<hi)hi=q;}if(lo>hi||hi<=0)return 0;*t0=lo;*axi=A;return 1;}
// nearest entry hit; rays start outside solids
static int trace(const float*o,const float*d,float tm,float*T,int*A,int any){float iv[3];for(int k=0;k<3;k++)iv[k]=1.f/(fabsf(d[k])<1e-9f?1e-9f:d[k]);int st[64],sp=0,h=-1;st[sp++]=0;while(sp){Node*n=&N[st[--sp]];float t;int a;if(!slab(n->a,n->b,o,iv,tm,&t,&a))continue;if(n->n){for(int i=n->s;i<n->s+n->n;i++)if(slab(B[i].a,B[i].b,o,iv,tm,&t,&a)&&t>0){tm=t;h=i;*A=a;if(any)return i;}}else{st[sp++]=n->l;st[sp++]=n->r;}}*T=tm;return h;}
static inline float rnd(unsigned long long*s);
/* Lamps: x y z, half sizes, red green blue, direction (0 all round, 1 up, -1 down) */
typedef struct{float p[3],e[3],c[3],dir;}Lamp;static Lamp*LP;static int nl;
static void lamplight(const float*P,const float*n,unsigned long long*s,const float*w,float k,float*L,float pick){if(!nl)return;float cum[1024],t=0;int m=nl>1024?1024:nl;
 for(int i=0;i<m;i++){float d2=.6f;for(int a=0;a<3;a++){float g=fabsf(P[a]-LP[i].p[a])-LP[i].e[a];if(g>0)d2+=g*g;}t+=d2>900?0:LP[i].c[0]/d2;cum[i]=t;}if(t<=0)return;
 float r=(pick>=0?pick:rnd(s))*t;int i=0;while(i<m-1&&cum[i]<r)i++;float pr=(cum[i]-(i?cum[i-1]:0))/t;if(pr<=0)return;Lamp*l=LP+i;float d[3],o[3],q=0;
 for(int a=0;a<3;a++){d[a]=l->p[a]+l->e[a]*(2*rnd(s)-1)-P[a];q+=d[a]*d[a];}float len=sqrtf(q);for(int a=0;a<3;a++){d[a]/=len;o[a]=P[a];}
 float c=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(c<=0)return;float g=1;if(l->dir!=0){g=-d[2]*l->dir;if(g<=0)return;if(l->dir<0)g=g*g*1.5f;}
 float T;int A;if(trace(o,d,len-.02f,&T,&A,1)>=0)return;if(q<.2f)q=.2f;for(int a=0;a<3;a++)L[a]+=w[a]*l->c[a]*c*g*k/(q*pr);}
static int inside(const float*p){for(int i=0;i<nb;i++){Box*b=B+i;if(p[0]>b->a[0]&&p[0]<b->b[0]&&p[1]>b->a[1]&&p[1]<b->b[1]&&p[2]>b->a[2]&&p[2]<b->b[2])return 1;}return 0;}
static inline float rnd(unsigned long long*s){*s^=*s<<13;*s^=*s>>7;*s^=*s<<17;return (float)((*s>>40)/16777216.0);}
static void hemi(const float*n,float u,float v,float*d,int full){if(full){float z=1-2*u,r=sqrtf(1-z*z),f=6.2831853f*v;d[0]=r*cosf(f);d[1]=r*sinf(f);d[2]=z;return;}
 float r=sqrtf(u),f=6.2831853f*v,x=r*cosf(f),y=r*sinf(f),z=sqrtf(fmaxf(0,1-u));if(fabsf(n[0])>.5f){d[0]=n[0]*z;d[1]=x;d[2]=y;}else if(fabsf(n[1])>.5f){d[1]=n[1]*z;d[0]=x;d[2]=y;}else{d[2]=n[2]*z;d[0]=x;d[1]=y;}}
static void radiance(const float*o0,const float*d0,unsigned long long*s,float*L){float o[3],d[3],w[3]={1,1,1};memcpy(o,o0,12);memcpy(d,d0,12);L[0]=L[1]=L[2]=0;
 for(int b=0;b<7;b++){float T;int A;int h=trace(o,d,1e6f,&T,&A,0);float n[3]={0,0,0};const float*alb;
  if(d[2]<0){float tg=-o[2]/d[2];if(tg>0&&(h<0||tg<T)){T=tg;h=-2;}}
  if(h==-1){float u=fmaxf(0,d[2]);float k=2.3f/3.14159f;L[0]+=w[0]*k*(1.08f-.26f*u);L[1]+=w[1]*k*(1.05f-.13f*u);L[2]+=w[2]*k*(1.02f+.08f*u);return;}
  if(h==-2){n[2]=1;alb=GA;}else{n[A]=d[A]>0?-1:1;alb=B[h].c;}
  for(int k=0;k<3;k++)o[k]+=d[k]*T+n[k]*.003f;
  for(int k=0;k<3;k++)w[k]*=alb[k];
  float c=n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2];if(c>0){float t;int a;if(trace(o,SUN,1e6f,&t,&a,1)<0)for(int k=0;k<3;k++)L[k]+=w[k]*SE[k]*c/3.14159f;}
  if(CACHE&&h>=0&&B[h].ch>=0){const float*e=look(h,A,n[A],o);for(int k=0;k<3;k++)L[k]+=w[k]*e[k]/3.14159f;return;}
  lamplight(o,n,s,w,1/3.14159f,L,-1);
  float m=fmaxf(w[0],fmaxf(w[1],w[2]));if(b>2){if(rnd(s)>m)return;for(int k=0;k<3;k++)w[k]/=m;}
  hemi(n,rnd(s),rnd(s),d,0);}}
int main(int c,char**v){int spp=atoi(v[1]);FILE*f=fopen("bake/scene.bin","rb");fseek(f,0,2);long sz=ftell(f)/4;rewind(f);float*D=malloc(sz*4);if(!fread(D,4,sz,f))return 1;fclose(f);
 nb=D[0];int nc=D[1],W=D[2],H=D[3];float*p=D+4;B=malloc(nb*sizeof(Box));for(int i=0;i<nb;i++,p+=10)memcpy(&B[i],p,40);build(0,nb);CH=p;AW=W;if(c>2){FILE*g=fopen(v[2],"rb");CACHE=malloc((size_t)W*H*12);if(!fread(CACHE,12,(size_t)W*H,g))return 2;fclose(g);}
 float*tail=p+(size_t)nc*16;nl=tail[0];LP=(Lamp*)(tail+1);tail+=1+nl*10;int np=tail[0];float*PT=tail+1;
 float q[3]={90,-75,95},l=sqrtf(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);for(int k=0;k<3;k++)SUN[k]=q[k]/l;
 float*O=calloc((size_t)W*H*4,4);
 #pragma omp parallel for schedule(dynamic,8)
 for(int i=0;i<nc;i++){float*q=p+i*16;int px=q[0],py=q[1],w=q[2],h=q[3];float*o=q+4,*u=q+7,*vv=q+10,*n=q+13;int full=n[0]==0&&n[1]==0&&n[2]==0;
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){float fu=w>1?x/(w-1.f):.5f,fv=h>1?y/(h-1.f):.5f;fu=.01f+.98f*fu;fv=.01f+.98f*fv;float P[3];for(int k=0;k<3;k++)P[k]=o[k]+u[k]*fu+vv[k]*fv+n[k]*.006f;float*R=O+4*((size_t)(py+y)*W+px+x);
   if(!full&&(inside(P)||P[2]<0)){R[3]=1;continue;}
   unsigned long long s=88172645463325252ULL^((unsigned long long)(py+y)*W+px+x)*2654435761ULL;for(int k=0;k<4;k++)rnd(&s);
   int g=(int)sqrtf(spp);double S[3]={0};for(int a=0;a<g;a++)for(int b=0;b<g;b++){float d[3],L[3];hemi(n,(a+rnd(&s))/g,(b+rnd(&s))/g,d,full);radiance(P,d,&s,L);if(!full){float one[3]={1,1,1};lamplight(P,n,&s,one,1/3.14159f,L,(b*g+a+rnd(&s))/(g*g));}float m=fmaxf(L[0],fmaxf(L[1],L[2]));if(m>4){for(int k=0;k<3;k++)L[k]*=4/m;}for(int k=0;k<3;k++)S[k]+=L[k];}
   for(int k=0;k<3;k++)R[k]=S[k]/(g*g)*3.14159f;R[3]=2;}}
 f=fopen("bake/out.bin","wb");fwrite(O,4,(size_t)W*H*4,f);fclose(f);
 /* Furniture: one value per vertex */
 if(!CACHE)np=0; /* the first pass only prepares the gather cache */
 float*V=calloc((size_t)np*3+3,4);
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<np;i++){float*q=PT+i*6,*n=q+3,P[3],one[3]={1,1,1};for(int k=0;k<3;k++)P[k]=q[k]+n[k]*.02f;unsigned long long s=88172645463325252ULL^(unsigned long long)(i+7)*2654435761ULL;for(int k=0;k<4;k++)rnd(&s);
  int g=(int)sqrtf(spp/2+1);double S[3]={0};for(int a=0;a<g;a++)for(int b=0;b<g;b++){float d[3],L[3],z=sqrtf(1-(a+rnd(&s))/g),f=6.2831853f*(b+rnd(&s))/g,r=sqrtf(fmaxf(0,1-z*z)),t[3],u[3],m;
   if(fabsf(n[0])<.7f){t[0]=0;t[1]=n[2];t[2]=-n[1];}else{t[0]=-n[2];t[1]=0;t[2]=n[0];}m=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);for(int k=0;k<3;k++)t[k]/=m;u[0]=n[1]*t[2]-n[2]*t[1];u[1]=n[2]*t[0]-n[0]*t[2];u[2]=n[0]*t[1]-n[1]*t[0];
   for(int k=0;k<3;k++)d[k]=t[k]*r*cosf(f)+u[k]*r*sinf(f)+n[k]*z;radiance(P,d,&s,L);lamplight(P,n,&s,one,1/3.14159f,L,(b*g+a+rnd(&s))/(g*g));m=fmaxf(L[0],fmaxf(L[1],L[2]));if(m>4)for(int k=0;k<3;k++)L[k]*=4/m;for(int k=0;k<3;k++)S[k]+=L[k];}
  for(int k=0;k<3;k++)V[i*3+k]=S[k]/(g*g)*3.14159f;}
 f=fopen("bake/vertices.bin","wb");fwrite(V,12,np,f);fclose(f);
 f=fopen("bake/probes.txt","w");float Z[4]={5.3f,8.6f,19.1f,29.6f};for(int z=0;z<4;z++)for(int y=0;y<27;y++)for(int x=0;x<40;x++){float P[3]={-8+x*2.f,-11+y*2.f,Z[z]};double S=0;unsigned long long s=99991+z*7919+y*131+x*7;if(!inside(P))for(int i=0;i<600;i++){float d[3],L[3];hemi(0,rnd(&s),rnd(&s),d,1);radiance(P,d,&s,L);S+=(L[0]+L[1]+L[2])/3;}fprintf(f,"%.4f ",S/600*3.14159);}fclose(f);return 0;}
