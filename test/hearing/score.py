"""Run the bird model over files: 3 s windows, 1 s step. Saves sparse scores. WORK is the folder with model/, birds/ and quiet/. score.py <outdir> <budget seconds> <files...>"""
import sys,os,time,csv,numpy as np,soundfile as sf,soxr,onnxruntime as ort
W=os.environ['WORK'];SR=32000
def load(f):
    x,r=sf.read(f,dtype='float32',always_2d=True);x=x.mean(1)
    return x if r==SR else soxr.resample(x,r,SR)
def phone(x):
    """a phone speaker across a living room: no bass, soft clipping, half a second of echo, a little hiss"""
    r=np.random.default_rng(1);n=len(x)+SR//2;f=np.fft.rfftfreq(n,1/SR);h=r.standard_normal(SR//2).astype('f4')*np.exp(-np.arange(SR//2)/SR*13.8);h*=.35/np.sqrt((h**2).sum());h[0]+=1
    y=np.tanh(x/(np.abs(x).max()+1e-9)*2.5);y=np.fft.irfft(np.fft.rfft(y,n)*np.fft.rfft(h,n)*(f**4/(f**4+550.**4))/(1+(f/11000)**4),n)[:len(x)]
    return (y/np.abs(y).max()*.25+r.standard_normal(len(x))*.0008).astype('f4')
def session(name='THREE_Q4',threads=4):
    o=ort.SessionOptions();o.intra_op_num_threads=threads;o.log_severity_level=3
    return ort.InferenceSession(f'{W}/model/BirdNET+_V3.0_Global_12K_{name}.onnx',o,providers=['CPUExecutionProvider'])
def windows(x):
    if len(x)<3*SR:x=np.pad(x,(0,3*SR-len(x)))
    return np.lib.stride_tricks.sliding_window_view(x,3*SR)[::SR]
def run(s,x,bs=8):
    w=windows(x);w=[w[i:i+bs] for i in range(0,len(w),bs)]
    # shortcut: digital silence is skipped, this model file can return NaN for all-zero input
    return np.nan_to_num(np.concatenate([s.run(['predictions'],{'input':np.array(b)+1e-9*np.sign(np.random.default_rng(0).standard_normal(b.shape)).astype('f4')})[0] for b in w]))
if __name__=='__main__':
    out,t0=sys.argv[1],time.time();os.makedirs(f'{W}/scores/{out}',exist_ok=True);s=session();n=0;d=0
    for f in sys.argv[3:]:
        o=f'{W}/scores/{out}/'+os.path.splitext(os.path.basename(f))[0]+'.npz'
        if os.path.exists(o):continue
        if time.time()-t0>float(sys.argv[2]):print('budget, more left');break
        x=load(f);x=phone(x) if out=='phone' else x;p=run(s,x);t,i=np.nonzero(p>.02);np.savez_compressed(o,t=t.astype('i4'),i=i.astype('i4'),p=p[t,i].astype('f4'),n=len(p));n+=1;d+=len(x)/SR
    print(out,n,'files',round(d/60),'min audio in',round(time.time()-t0),'s')
