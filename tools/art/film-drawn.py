# Yorrun's son, whom the fights have no drawing of, drawn for the close shots. He is made of plain shapes and pen
# strokes, so that the film can move his eyes, lids, brows and mouth (src/film/puppets.ts).
#   pip install numpy opencv-python-headless ; python3 tools/art/film-drawn.py   (needs node and playwright)
import json, os, random, subprocess, tempfile
import cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

def hatch(clip, lines, col, op, w=(2, 5)):
    """pen strokes that follow a form: each (x0, y0, x1, y1, bow) is a run of them from one side to the other"""
    o = f'<g clip-path="url(#{clip})" fill="{col}" opacity="{op}">'
    for (ax, ay, bx, by), (dx, dy), n, bow in lines:
        for i in range(n):
            k = (i + random.uniform(-.25, .25)) / max(1, n - 1); x, y = ax + (bx - ax) * k, ay + (by - ay) * k; L = random.uniform(.6, 1.1); ex, ey = x + dx * L, y + dy * L; W = random.uniform(*w); mx, my = (x + ex) / 2 + bow, (y + ey) / 2
            o += f'<path d="M{x:.0f},{y:.0f} Q{mx - W:.0f},{my:.0f} {ex:.0f},{ey:.0f} Q{mx + W:.0f},{my + W:.0f} {x:.0f},{y:.0f}Z"/>'
    return o + '</g>'
BLUR = '<defs><filter id="s" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter><filter id="s2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter></defs>'

def son():
    random.seed(4)
    S='stroke="#150d10" stroke-linejoin="round" stroke-linecap="round"'
    def eye(cx,cy,f):
        # big and round, the lid heavy on top; f: outer side
        e=f'M{cx-66},{cy+6} C{cx-58},{cy-36} {cx-20},{cy-47} {cx+4},{cy-46} C{cx+40},{cy-45} {cx+62},{cy-22} {cx+66},{cy+6} C{cx+56},{cy+34} {cx+24},{cy+43} {cx},{cy+43} C{cx-28},{cy+43} {cx-56},{cy+33} {cx-66},{cy+6}Z'
        return f'''<clipPath id="e{f}"><path d="{e}"/></clipPath><path d="{e}" fill="#f3ead9"/><g clip-path="url(#e{f})"><path d="M{cx-80},{cy-70}H{cx+80}V{cy-16}Q{cx},{cy-32} {cx-80},{cy-12}Z" fill="#b9a89b"/>
    <circle cx="{cx}" cy="{cy}" r="35" fill="#3a2216"/><circle cx="{cx}" cy="{cy+6}" r="27" fill="#6e4322"/><path d="M{cx-26},{cy+10}A27,27 0 0 0 {cx+26},{cy+10}Q{cx},{cy+22} {cx-26},{cy+10}Z" fill="#a06a35"/><circle cx="{cx}" cy="{cy}" r="17" fill="#0c0708"/><ellipse cx="{cx-12}" cy="{cy-14}" rx="11" ry="12" fill="#fff"/><circle cx="{cx+13}" cy="{cy+14}" r="5" fill="#ffe9c8"/></g>
    <path d="M{cx-70},{cy+12} C{cx-60},{cy-38} {cx-20},{cy-50} {cx+4},{cy-49} C{cx+42},{cy-47} {cx+66},{cy-22} {cx+70},{cy+12}" fill="none" {S} stroke-width="11"/><path d="M{cx-44},{cy+36} Q{cx},{cy+52} {cx+44},{cy+34}" fill="none" {S} stroke-width="4" opacity=".75"/>
    <path d="M{cx-56},{cy-46} Q{cx},{cy-74} {cx+56},{cy-44}" fill="none" {S} stroke-width="4" opacity=".45"/>'''
    def lock(x0,y0,x1,y1,w,b=0,fill='#15111a'):
        mx,my=(x0+x1)/2+b,(y0+y1)/2; return f'<path d="M{x0-w},{y0} Q{mx-w*.9},{my} {x1},{y1} Q{mx+w*.9},{my} {x0+w},{y0}Z" fill="{fill}" {S} stroke-width="5"/>'
    face='M480,420 C472,300 560,210 726,206 C892,210 980,300 972,420 C972,500 966,560 936,612 C904,662 842,716 788,742 C750,756 702,756 664,742 C610,716 548,662 516,612 C486,560 480,500 480,420Z'
    o=[BLUR]
    # hair behind
    o.append(f'<path d="M414,470 C380,250 500,74 726,66 C952,74 1072,250 1038,470 C1030,560 1010,610 984,646 L968,560 L470,560 L470,646 C440,610 420,560 414,470Z" fill="#100c14" {S} stroke-width="9"/>')
    # ears
    for s in(-1,1):
        x=726+s*252; o.append(f'<path d="M{x},{430} C{x+s*40},{392} {x+s*64},{430} {x+s*50},{482} C{x+s*40},{524} {x+s*16},{540} {x-s*8},{532}Z" fill="{"#b06a3c" if s<0 else "#7c4630"}" {S} stroke-width="7"/><path d="M{x+s*12},{440} C{x+s*34},{430} {x+s*40},{456} {x+s*18},{492}" fill="none" {S} stroke-width="4" opacity=".7"/>')
    # neck, then the blanket round him
    o.append(f'<path d="M640,690 L632,860 L820,860 L812,690Z" fill="#7d452c" {S} stroke-width="7"/><path d="M640,700 Q726,790 812,700 L814,770 Q726,830 636,770Z" fill="#4c2620"/>')
    body='M150,1024 C160,900 250,826 420,790 C500,772 560,752 606,716 C650,800 800,800 846,716 C892,752 952,772 1032,790 C1202,826 1292,900 1302,1024Z'
    o.append(f'<clipPath id="b"><path d="{body}"/></clipPath><path d="{body}" fill="#8a5527"/><g clip-path="url(#b)"><path d="M1302,1024 V700 H1010 C1000,850 1010,950 960,1024Z" fill="#54301f"/><path d="M150,1024 C170,900 260,830 420,796 L400,830 C280,870 230,930 226,1024Z" fill="#b87a3a"/>')
    o.append(f'<path d="M1040,770 C900,900 700,960 470,1040 L690,1060 C880,980 1050,900 1180,820Z" fill="#a51f22" {S} stroke-width="7"/><path d="M1106,792 C960,920 800,990 610,1050 L690,1060 C880,980 1050,900 1180,820Z" fill="#6d1119"/>')
    for i in range(70):
        x=random.randint(170,1290); y=random.randint(800,1000); o.append(f'<path d="M{x},{y} q{random.randint(-10,10)},{random.randint(14,34)} {random.randint(-8,8)},{random.randint(30,58)}" stroke="#2c170f" stroke-width="{random.choice((2,2,3))}" fill="none" opacity=".4" stroke-linecap="round"/>')
    o.append('</g>'+f'<path d="{body}" fill="none" {S} stroke-width="9"/>')
    # the collar, folded over
    o.append(f'<path d="M560,730 C520,770 508,820 560,856 C640,905 812,905 892,856 C944,820 932,770 892,730 C880,800 800,846 726,846 C652,846 572,800 560,730Z" fill="#9c622d" {S} stroke-width="8"/><path d="M892,730 C880,800 800,846 726,846 C790,870 870,868 905,842 C938,812 930,770 892,730Z" fill="#5f3620"/><path d="M600,820 Q726,900 850,826" fill="none" {S} stroke-width="4" opacity=".6"/>')
    # face: lit from the left, shade on the right
    o.append(f'<clipPath id="f"><path d="{face}"/></clipPath><path d="{face}" fill="#b9713f"/><g clip-path="url(#f)"><path d="M1000,180 H870 C905,330 905,420 880,520 C862,610 800,690 700,760 H1000Z" fill="#8b4e31"/><path d="M470,180 H1000 V372 C900,300 860,352 800,326 C720,352 640,312 560,360 C520,372 500,400 470,440Z" fill="#7b4430" opacity=".8"/><path d="M478,420 C480,560 522,640 590,694 L560,700 L450,600Z" fill="#dd9450" opacity=".75"/><ellipse cx="575" cy="588" rx="52" ry="26" fill="#cf6f47" opacity=".65"/><ellipse cx="868" cy="588" rx="46" ry="25" fill="#9f4a37" opacity=".6"/></g><path d="{face}" fill="none" {S} stroke-width="9"/>')
    for x,y in((548,574),(572,590),(598,576),(846,578),(872,590),(892,572)): o.append(f'<circle cx="{x}" cy="{y}" r="4" fill="#6b3524" opacity=".7"/>')
    o.append('<g clip-path="url(#f)"><g filter="url(#s)"><path d="M900,300 C930,460 900,600 800,760 H1000 V300Z" fill="#5e2f27" opacity=".75"/><ellipse cx="606" cy="470" rx="92" ry="66" fill="#7b3f2c" opacity=".7"/><ellipse cx="846" cy="470" rx="90" ry="66" fill="#5e2f27" opacity=".7"/><ellipse cx="560" cy="610" rx="60" ry="46" fill="#f0aa62" opacity=".65"/><ellipse cx="716" cy="720" rx="60" ry="22" fill="#e09a58" opacity=".55"/><ellipse cx="726" cy="690" rx="56" ry="12" fill="#6d382a" opacity=".6"/></g><g filter="url(#s2)"><path d="M700,430 C704,500 700,540 704,570 L722,574 C720,520 722,470 720,430Z" fill="#eda662" opacity=".7"/><path d="M500,360 C580,330 860,330 950,360 V300 H500Z" fill="#4c2620" opacity=".7"/></g></g>')
    o.append(hatch('f', [((900,372,842,690),(44,-26),26,4),((876,350,930,350),(26,40),9,0),((520,370,690,350),(10,30),16,0),((770,350,930,368),(10,32),14,0),((640,716,800,722),(24,16),10,0),((520,560,560,640),(-26,-22),7,0)], '#3a1a16', .5))
    o.append(eye(606,470,'l')+eye(846,470,'r'))
    # brows, raised in the middle
    o.append(f'<path d="M524,378 C560,352 620,334 672,340 L676,358 C626,356 572,374 534,396Z" fill="#150f14"/><path d="M928,378 C892,352 832,334 780,340 L776,358 C826,356 880,374 918,396Z" fill="#150f14"/>')
    # nose and mouth
    o.append(f'<path d="M716,520 C704,556 694,574 704,584 Q726,598 750,584" fill="none" {S} stroke-width="6"/><path d="M730,500 Q752,560 752,582 L734,590 Q746,560 726,506Z" fill="#8b4e31" opacity=".8"/>')
    o.append('<path d="M674,660 Q700,650 726,656 Q752,650 780,660 Q756,682 726,683 Q698,682 674,660Z" fill="#8f4636"/><path d="M700,672 Q726,680 752,671" fill="none" stroke="#c97a58" stroke-width="5" opacity=".7" stroke-linecap="round"/>')
    o.append(f'<path d="M668,660 Q700,648 726,655 Q752,648 786,660" fill="none" {S} stroke-width="8"/><path d="M692,686 Q726,698 762,686" fill="none" {S} stroke-width="5" opacity=".55"/>')
    # hair in front: a rough cut fringe
    o.append(f'<path d="M440,430 C420,240 540,96 726,92 C912,96 1032,240 1012,430 C1002,480 990,500 974,520 C984,470 978,430 962,392 C958,410 950,424 940,434 C938,390 924,356 902,326 C900,350 892,368 880,382 C872,350 852,326 828,308 C828,330 822,344 812,356 C800,330 780,312 758,304 C754,336 742,356 722,378 C716,344 704,322 690,306 C680,334 664,350 640,362 C640,338 634,322 624,310 C606,346 582,368 548,386 C550,360 546,346 540,336 C508,372 490,420 478,520 C460,500 448,480 440,430Z" fill="#17121c" {S} stroke-width="7"/>')
    o.append('<g fill="none" stroke="#150d10" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M690,306 C694,250 704,200 722,150M540,336 C560,270 596,210 640,170M902,326 C880,260 850,210 816,170M624,310 C630,270 644,230 664,196M828,308 C820,270 806,230 786,196"/></g>')
    o.append('<g fill="none" stroke="#4a4f72" stroke-linecap="round" opacity=".85"><path d="M520,232 C560,160 640,126 716,124" stroke-width="12"/><path d="M560,236 C600,186 660,164 720,162" stroke-width="7"/><path d="M800,136 C870,156 920,200 944,250" stroke-width="6" opacity=".6"/></g>')
    o.append(f'<clipPath id="h"><path d="M440,430 C420,240 540,96 726,92 C912,96 1032,240 1012,430 L974,520 C984,470 978,430 940,334 C900,300 560,300 512,334 C490,420 478,520 478,520 C460,500 448,480 440,430Z"/></clipPath>'+hatch('h', [((470,330,700,110),(-22,120),26,-14),((740,110,980,330),(28,120),24,14),((480,240,560,150),(-14,70),8,-8)], '#3c4468', .75, (1.5, 4)))
    o.append(f'<path d="M640,96 C620,60 650,40 676,34 C668,60 690,74 712,92Z M740,92 C750,56 790,50 820,60 C796,70 800,90 806,106Z" fill="#17121c" {S} stroke-width="6"/>')
    o.append(hatch('b', [((250,850,560,800),(-30,80),34,-8),((560,870,900,900),(6,70),26,0),((1000,830,1270,900),(40,110),40,8),((1020,790,1220,850),(36,80),22,8),((620,860,840,860),(4,40),16,0)], '#22100c', .5, (2, 5)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1452" height="1024" viewBox="0 0 1452 1024">{"".join(o)}</svg>')

# eyes: middle and half size; mouth: its two corners; then chin, neck and the length of the head
RIGS = {
 'son': (son, [[606, 470, 62, 43], [846, 470, 62, 43]], [668, 657, 786, 657], 750, [726, 790], 660),
}
JS = "const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1452,height:1024}});await p.setContent('<style>*{margin:0}body{background:transparent}</style>'+fs.readFileSync(process.argv[2],'utf8'));await p.screenshot({path:process.argv[3],omitBackground:true});await b.close()})()"

if __name__ == '__main__':
    J = f'{ROOT}/src/data/filmCast.json'; data = json.load(open(J)); tmp = tempfile.mkdtemp(); open(f'{tmp}/r.js', 'w').write(JS)
    for id, (draw, eyes, mouth, chin, neck, head) in RIGS.items():
        open(f'{tmp}/{id}.svg', 'w').write(draw()); subprocess.run(['node', f'{tmp}/r.js', f'{tmp}/{id}.svg', f'{tmp}/{id}.png'], check=True)
        im = cv2.imread(f'{tmp}/{id}.png', cv2.IMREAD_UNCHANGED); H, W = im.shape[:2]; cv2.imwrite(f'{ROOT}/public/art/cast/{id}-f.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 90])
        data[id] = {'f': dict(h=H, w=W, face=0, neck=neck, waist=H * 1.2, hip=H * 1.5, eyes=eyes, mouth=mouth, chin=chin, arms=[], legs=[], head=head, parts=[[0, 0, W, H, 0, 0]], sheet=[W, H])}
    json.dump(data, open(J, 'w'), separators=(',', ':'))
