"""Ícones do site (icon.png, apple-icon.png, favicon.ico) a partir do sprite do Orquestrador.
Uso: python -I scripts/icone.py orq.json app"""
import json, sys
from PIL import Image, ImageDraw, ImageFilter
pix = json.load(open(sys.argv[1]))
x0=min(p["x"] for p in pix); x1=max(p["x"] for p in pix); y0=min(p["y"] for p in pix); y1=max(p["y"] for p in pix)
W,H=x1-x0+1,y1-y0+1
G=36  # grade lógica do ícone
def render(S, glow=True, bg="#111a23", raio=0.19):
    k=S//G; m=(S-k*G)//2
    im=Image.new("RGBA",(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,S-1,S-1], radius=int(S*raio), fill=bg)
    ox=(G-W)//2 - x0; oy=(G-H)//2 - y0 + 1
    P=lambda v: m+v*k
    if glow:
        g=Image.new("RGBA",(S,S),(0,0,0,0)); gd=ImageDraw.Draw(g)
        lx,ly=P(-11+ox+0.5),P(2.5+oy); R=S*0.34
        gd.ellipse([lx-R,ly-R,lx+R,ly+R], fill=(255,196,112,70))
        g=g.filter(ImageFilter.GaussianBlur(S*0.09))
        mask=Image.new("L",(S,S),0); ImageDraw.Draw(mask).rounded_rectangle([0,0,S-1,S-1], radius=int(S*raio), fill=255)
        im=Image.composite(Image.alpha_composite(im,g), im, mask); d=ImageDraw.Draw(im)
    for p in pix:
        X=P(p["x"]+ox); Y=P(p["y"]+oy)
        d.rectangle([X,Y,X+k-1,Y+k-1], fill=p["c"])
    return im
out=sys.argv[2]
big=render(512); big.save(out+"/icon.png")
render(180, raio=0).save(out+"/apple-icon.png")
big.save(out+"/favicon.ico", sizes=[(16,16),(32,32),(48,48)])
