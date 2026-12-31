# câmera de referência fixa e ida e volta entre imagem e mundo
import numpy as np, sys, json
EL,AZ=np.radians(35.0),0.0
class Cam:
    def __init__(s,el,d,t,f,az=0.0):
        s.el,s.d,s.t,s.f,s.az=el,d,np.array(t,float),f,az
        ca,sa,ce,se=np.cos(az),np.sin(az),np.cos(el),np.sin(el)
        s.fw=-np.array([sa*ce,se,ca*ce]); s.r=np.array([ca,0,-sa]); s.up=np.cross(s.r,s.fw); s.C=s.t-s.fw*d
    def p(s,X):
        P=np.atleast_2d(np.array(X,float))-s.C; z=P@s.fw; return np.stack([672+s.f*(P@s.r)/z,378-s.f*(P@s.up)/z],1)
    def u(s,px,py,y):
        D=s.fw+s.r*((px-672)/s.f)+s.up*((378-py)/s.f); k=(y-s.C[1])/D[1]; return s.C+D*k
PT=[((-1,0,41.5),(662,628)),((6.6,31.5,-23.4),(735,128)),((45.6,26,-25.6),(1078,195)),((28,26,-25.6),(893,183)),((4.1,22,-7.4),(679,235)),((1.6,13,8.6),(662,378)),((38,9,18),(1050,440)),((-15,17,-3),(552,300)),((-31,8,23),(355,430)),((-28.5,0,43),(378,590)),((3,0,45),(690,632))]
X=[p[0] for p in PT]; U=np.array([p[1] for p in PT],float)
def fit(el,d):
    q=np.array([2,12,5,d*9.]);
    for it in range(200):
        g=lambda q:(Cam(el,d,q[:3],q[3]).p(X)-U).ravel(); r=g(q); J=np.zeros((len(r),4))
        for i in range(4):
            h=np.zeros(4); h[i]=1e-4*max(1,abs(q[i])); J[:,i]=(g(q+h)-r)/h[i]
        q=q-np.linalg.solve(J.T@J+np.diag([1,1,1,1e-4]),J.T@r)*.6
    return q,np.sqrt((g(q)**2).reshape(-1,2).sum(1).mean())
if __name__=='__main__':
    for el in (30,35,40):
        for d in (120,150,180): q,e=fit(np.radians(el),d); print(el,d,np.round(q,1),'%.0f px'%e)
