from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import json,re,sys,subprocess,tempfile,shutil,socket,webbrowser,secrets,threading,time

home=Path(__file__).resolve().parent
LAN='--lan' in sys.argv
PORT=8765
try: ip=socket.gethostbyname(socket.gethostname())
except OSError: ip='127.0.0.1'
HOSTS={f'127.0.0.1:{PORT}',f'localhost:{PORT}'}|({f'{ip}:{PORT}'} if LAN else set())
files={}
slot=threading.BoundedSemaphore(2)

def expire(key):
    item=files.pop(key,None)
    if item: shutil.rmtree(item.parent,ignore_errors=True)

class Handler(BaseHTTPRequestHandler):
    def reply(self,data,ctype='text/plain; charset=utf-8'):
        if isinstance(data,str): data=data.encode()
        self.send_response(200)
        self.send_header('Content-Type',ctype)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers();self.wfile.write(data)
    def do_GET(self):
        if self.headers.get('Host') not in HOSTS: return self.send_error(403)
        if self.path=='/': return self.reply((home/'AAI Suite Updated.html').read_bytes(),'text/html; charset=utf-8')
        if self.path=='/api/ready': return self.reply('AAI-YT')
        if self.path=='/charts/fpso-area-map.png': return self.reply((home/'charts'/'fpso-area-map.png').read_bytes(),'image/png')
        file=files.get(self.path[6:]) if self.path.startswith('/file/') else None
        if not file: return self.send_error(404)
        with file.open('rb') as src:
            self.send_response(200)
            self.send_header('Content-Type','application/octet-stream')
            self.send_header('Content-Disposition','attachment; filename="'+file.name+'"')
            self.send_header('Content-Length',str(file.stat().st_size))
            self.end_headers();shutil.copyfileobj(src,self.wfile)
    def do_POST(self):
        if self.path!='/api/download' or self.headers.get('X-AAI')!='1' or self.headers.get('Host') not in HOSTS: return self.send_error(403)
        try:
            size=int(self.headers['Content-Length'])
            if not 0<size<512: raise ValueError()
            data=json.loads(self.rfile.read(size));v,k,q=data['id'],data['kind'],data['q']
            if not re.fullmatch('[a-zA-Z0-9_-]{11}',v) or q not in ('360','480','720','1080','1440','2160'): raise ValueError()
            args={'video':['-f',f'bv[height<={q}][ext=mp4]+ba[ext=m4a]/b[height<={q}][ext=mp4]','--merge-output-format','mp4'],'audio':['-x','--audio-format','mp3'],'fa':[],'en':[]}[k]
            if not args: args=['--skip-download','--write-subs','--write-auto-subs','--sub-langs',k,'--convert-subs','srt']
        except Exception: return self.send_error(400)
        if not slot.acquire(False): return self.send_error(503)
        folder=Path(tempfile.mkdtemp());key=secrets.token_hex(16)
        try:
            # Optional sign-in cookies, for when YouTube asks to confirm you are not a bot.
            cookies=['--cookies',str(home/'cookies.txt')] if (home/'cookies.txt').is_file() else []
            subprocess.run([sys.executable,'-m','yt_dlp','--ignore-config',*cookies,'--no-playlist','--max-filesize','2G','--match-filter','!is_live','-o','%(id)s.%(ext)s',*args,'https://www.youtube.com/watch?v='+v],cwd=folder,timeout=1800,check=True)
            ext={'video':'mp4','audio':'mp3'}.get(k,'srt')
            files[key]=next(folder.glob('*.'+ext))
            timer=threading.Timer(3600,expire,[key]);timer.daemon=True;timer.start()
        except Exception as exc:
            print(exc);shutil.rmtree(folder,ignore_errors=True);return self.send_error(502)
        finally: slot.release()
        self.reply('/file/'+key)

if __name__=='__main__':
    server=None
    for PORT in (8765,8080,8888,18765,28765,38765):
        try: server=ThreadingHTTPServer(('0.0.0.0' if LAN else '127.0.0.1',PORT),Handler);break
        except OSError as exc: print(f'Port {PORT} unavailable ({exc.winerror if hasattr(exc,"winerror") else exc}); trying next')
    if server is None: raise SystemExit('No free port found.')
    HOSTS.update({f'127.0.0.1:{PORT}',f'localhost:{PORT}'}|({f'{ip}:{PORT}'} if LAN else set()))
    if LAN: print('Phone (trusted Wi-Fi only): http://'+ip+f':{PORT}/#youtube')
    else: print('Local only. To use from a phone on the same Wi-Fi, run: Start.cmd --lan')
    print(f'Open: http://127.0.0.1:{PORT}/')
    webbrowser.open(f'http://127.0.0.1:{PORT}/')
    server.serve_forever()
