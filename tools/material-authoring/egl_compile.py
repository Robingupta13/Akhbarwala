"""Compile and link expanded Three.js shader variants on Linux Mesa GLES3.
Software driver validation is not a GPU benchmark.
Usage: python tools/material-authoring/egl_compile.py /tmp/shaders
"""
import ctypes as C, pathlib, sys, os
os.environ.setdefault('EGL_PLATFORM','surfaceless');os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
I=C.c_int;U=C.c_uint;P=C.c_void_p;S=C.c_char_p
def fn(lib,name,ret,args):
 f=getattr(lib,name);f.restype=ret;f.argtypes=args;return f
get=fn(E,'eglGetDisplay',P,[P]);init=fn(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])
d=get(None);a=I();b=I();assert init(d,C.byref(a),C.byref(b)), 'eglInitialize'
bind=fn(E,'eglBindAPI',U,[U]);assert bind(0x30A0)
choose=fn(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])
attrs=(I*11)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3038)
conf=P();n=I();assert choose(d,attrs,C.byref(conf),1,C.byref(n)) and n.value
surf=fn(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])(d,conf,(I*5)(0x3057,8,0x3056,8,0x3038))
ctx=fn(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)])(d,conf,None,(I*3)(0x3098,3,0x3038))
assert ctx and surf and fn(E,'eglMakeCurrent',U,[P,P,P,P])(d,surf,surf,ctx)
gs=fn(G,'glGetString',S,[U]);print('GL:',gs(0x1F02).decode(),gs(0x1F01).decode())
create=fn(G,'glCreateShader',U,[U]);source=fn(G,'glShaderSource',None,[U,I,C.POINTER(S),C.POINTER(I)]);comp=fn(G,'glCompileShader',None,[U]);query=fn(G,'glGetShaderiv',None,[U,U,C.POINTER(I)]);log=fn(G,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),P])
cp=fn(G,'glCreateProgram',U,[]);attach=fn(G,'glAttachShader',None,[U,U]);link=fn(G,'glLinkProgram',None,[U]);pq=fn(G,'glGetProgramiv',None,[U,U,C.POINTER(I)]);pl=fn(G,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),P])
root=pathlib.Path(sys.argv[1])
for vertex in sorted(root.glob('*.vert')):
 program=cp()
 for path,kind in [(vertex,0x8B31),(vertex.with_suffix('.frag'),0x8B30)]:
  raw=path.read_bytes();s=create(kind);p=S(raw);source(s,1,C.byref(p),None);comp(s);ok=I();query(s,0x8B81,C.byref(ok))
  if not ok.value:
   length=I();query(s,0x8B84,C.byref(length));msg=C.create_string_buffer(max(length.value,1));log(s,length.value,None,msg);raise RuntimeError(str(path)+'\n'+msg.value.decode())
  attach(program,s)
 link(program);ok=I();pq(program,0x8B82,C.byref(ok))
 if not ok.value:
  length=I();pq(program,0x8B84,C.byref(length));msg=C.create_string_buffer(max(length.value,1));pl(program,length.value,None,msg);raise RuntimeError(vertex.stem+'\n'+msg.value.decode())
 print('COMPILE + LINK PASS',vertex.stem)
