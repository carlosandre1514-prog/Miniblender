import json,struct,sys
import numpy as np
f=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',f[12:16])[0]; J=json.loads(f[20:20+n]); B=f[20+n+8:]
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or 0; w=np.dtype(t).itemsize*k
    if s and s!=w: x=np.frombuffer(B,np.uint8,count=s*(a['count']-1)+w,offset=o); x=np.lib.stride_tricks.as_strided(x,(a['count'],w),(s,1)).copy().view(t).reshape(-1,k)
    else: x=np.frombuffer(B,t,count=a['count']*k,offset=o).reshape(-1,k)
    if a.get('normalized'): x=x/ {5120:127,5121:255,5122:32767,5123:65535}[a['componentType']]
    return x.astype(np.float64) if t!=np.uint32 else x
print(J.get('extensionsUsed'),len(J['nodes']),'nos',[a['name'] for a in J.get('animations',[])])
def loc(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4); x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M[:3,:3]=R*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
def walk(i,W,d):
    n=J['nodes'][i]; W=W@loc(n); s=''
    if 'mesh' in n:
        for p in J['meshes'][n['mesh']]['primitives']:
            P=acc(p['attributes']['POSITION']); P=P@W[:3,:3].T+W[:3,3]; s+=f" {J['accessors'][p['indices']]['count']//3}t x[{P[:,0].min()*1000:.0f},{P[:,0].max()*1000:.0f}] y[{P[:,1].min()*1000:.0f},{P[:,1].max()*1000:.0f}] z[{P[:,2].min()*1000:.0f},{P[:,2].max()*1000:.0f}]"
    print('  '*d+n.get('name','?'),[round(v*1000) for v in W[:3,3]],s,'pele' if 'skin' in n else '')
    for c in n.get('children',[]): walk(c,W,d+1)
for r in J['scenes'][0]['nodes']: walk(r,np.eye(4),0)
